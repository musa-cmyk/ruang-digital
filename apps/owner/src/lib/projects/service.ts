/**
 * @file apps/owner/src/lib/projects/service.ts
 * @description Owner access to projects, stages and tasks. The database enforces the rules.
 */

import type { CrmError, CrmResult, MilestoneRead, ProjectOverview, ProjectStatus, TaskRead } from '@ruang-digital/types';
import { createClient } from '../supabase/server';
import { getAuthorizedWorkspace } from '../crm/auth';

const MESSAGES: Array<[RegExp, string]> = [
  [/finish all work/i, 'Selesaikan semua tugas dan tahap dulu sebelum menandai proyek selesai.'],
  [/project is closed/i, 'Proyek ini sudah ditutup. Ubah statusnya dulu kalau mau melanjutkan.'],
  [/reason is required|blocker_reason|note_required/i, 'Tulis alasannya, minimal 3 huruf.'],
  [/projects_dates/i, 'Tenggat tidak boleh sebelum tanggal mulai.'],
  [/tasks_milestone_same_project/i, 'Tahap yang masih punya tugas tidak bisa dihapus. Hapus tugasnya dulu.'],
  [/active client not found/i, 'Pilih klien yang masih aktif.'],
  [/does not match the quotation/i, 'Klien harus sama dengan klien di penawaran.'],
  [/issued quotation not found/i, 'Terbitkan penawarannya dulu sebelum membuat proyek.'],
  [/1 and 20 stages/i, 'Isi 1 sampai 20 tahap.'],
  [/not found/i, 'Data tidak ditemukan.'],
];

function projectError(error: { message?: string; code?: string }): CrmError {
  const known = MESSAGES.find(([pattern]) => pattern.test(error.message ?? ''));
  if (known) return { code: 'CONFLICT', message: known[1] };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514' || error.code === '22P02' || error.code === '22003') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa lagi, lalu simpan.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}

async function ownerClient() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}
type OwnerClient = Awaited<ReturnType<typeof ownerClient>>['supabase'];

async function run<T>(call: (supabase: OwnerClient) => PromiseLike<{ data: T | null; error: { message: string; code: string } | null }>): Promise<CrmResult<T>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data, error } = await call(supabase);
  return error ? { success: false, error: projectError(error) } : { success: true, data: data as T };
}

export const listProjects = () => run<ProjectOverview[]>((db) => db.from('project_overview').select('*').order('deadline', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false }));

export interface ProjectDetail { project: ProjectOverview; stages: MilestoneRead[]; tasks: TaskRead[] }

export async function getProject(id: string): Promise<CrmResult<ProjectDetail>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const [project, stages, tasks] = await Promise.all([
    supabase.from('project_overview').select('*').eq('id', id).maybeSingle(),
    supabase.from('milestones').select('*').eq('project_id', id).order('sort_order').order('created_at'),
    supabase.from('tasks').select('*').eq('project_id', id).order('created_at'),
  ]);
  const failed = project.error ?? stages.error ?? tasks.error;
  if (failed) return { success: false, error: projectError(failed) };
  if (!project.data) return { success: false, error: { code: 'NOT_FOUND', message: 'Proyek tidak ditemukan.' } };
  return { success: true, data: { project: project.data, stages: stages.data ?? [], tasks: tasks.data ?? [] } };
}

export type OpenTask = TaskRead & { project_name: string; client_name: string };

/** Open tasks of projects that are still running, soonest deadline first. */
export async function listOpenTasks(): Promise<CrmResult<OpenTask[]>> {
  const [tasks, projects] = await Promise.all([
    run<TaskRead[]>((db) => db.from('tasks').select('*').in('status', ['TODO', 'IN_PROGRESS', 'BLOCKED']).order('due_date', { ascending: true, nullsFirst: false }).order('created_at')),
    listProjects(),
  ]);
  if (!tasks.success) return tasks;
  if (!projects.success) return projects;
  const running = new Map(projects.data.filter((project) => !['COMPLETED', 'CANCELLED', 'ON_HOLD'].includes(project.status)).map((project) => [project.id, project]));
  return { success: true, data: tasks.data.flatMap((task) => { const project = running.get(task.project_id); return project ? [{ ...task, project_name: project.name, client_name: project.client_name }] : []; }) };
}

export interface CreateProjectInput { clientId: string; quotationVersionId: string | null; name: string; description: string | null; startDate: string | null; deadline: string | null; stages: string[] }
export const createProject = (input: CreateProjectInput) => run<string>((db) => db.rpc('create_project', {
  p_client_id: input.clientId, p_quotation_version_id: input.quotationVersionId, p_name: input.name, p_description: input.description, p_start_date: input.startDate, p_deadline: input.deadline, p_milestones: input.stages,
}));
export const setProjectStatus = (id: string, status: ProjectStatus, note: string | null) => run<undefined>((db) => db.rpc('set_project_status', { p_project_id: id, p_status: status, p_note: note }));

export type ProjectDetailsInput = Pick<ProjectOverview, 'name' | 'description' | 'start_date' | 'deadline'>;
export const updateProject = (id: string, { name, description, start_date, deadline }: ProjectDetailsInput) => run<null>((db) => db.from('projects').update({ name, description, start_date, deadline }).eq('id', id));

export const addStage = (projectId: string, name: string, weight: number, order: number) => run<null>((db) => db.from('milestones').insert({ project_id: projectId, name, weight, sort_order: order }));
export type StageChange = Partial<Pick<MilestoneRead, 'name' | 'weight' | 'is_done'>>;
export const updateStage = (id: string, { name, weight, is_done }: StageChange) => run<null>((db) => db.from('milestones').update({ name, weight, is_done }).eq('id', id));
export const deleteStage = (id: string) => run<null>((db) => db.from('milestones').delete().eq('id', id));

export type NewTask = Pick<TaskRead, 'project_id' | 'milestone_id' | 'title' | 'priority' | 'due_date'>;
export const addTask = ({ project_id, milestone_id, title, priority, due_date }: NewTask) => run<null>((db) => db.from('tasks').insert({ project_id, milestone_id, title, priority, due_date }));
export type TaskChange = Partial<Pick<TaskRead, 'milestone_id' | 'title' | 'status' | 'priority' | 'due_date' | 'blocker_reason'>>;
export const updateTask = (id: string, { milestone_id, title, status, priority, due_date, blocker_reason }: TaskChange) => run<null>((db) => db.from('tasks').update({ milestone_id, title, status, priority, due_date, blocker_reason }).eq('id', id));
export const deleteTask = (id: string) => run<null>((db) => db.from('tasks').delete().eq('id', id));
