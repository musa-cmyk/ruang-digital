'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult, ProjectStatus } from '@ruang-digital/types';
import { withMails } from '../mails/after';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) { revalidatePath('/projects', 'layout'); revalidatePath('/dashboard'); }
  return result;
}

export async function createProjectAction(input: service.CreateProjectInput) { return refreshed(withMails(service.createProject(input))); }
export async function setProjectStatusAction(id: string, status: ProjectStatus, note: string | null) { return refreshed(service.setProjectStatus(id, status, note)); }
export async function updateProjectAction(id: string, input: service.ProjectDetailsInput) { return refreshed(service.updateProject(id, input)); }
export async function addStageAction(projectId: string, name: string, weight: number, order: number) { return refreshed(service.addStage(projectId, name, weight, order)); }
export async function updateStageAction(id: string, change: service.StageChange) { return refreshed(service.updateStage(id, change)); }
export async function deleteStageAction(id: string) { return refreshed(service.deleteStage(id)); }
export async function addTaskAction(input: service.NewTask) { return refreshed(service.addTask(input)); }
export async function updateTaskAction(id: string, change: service.TaskChange) { return refreshed(service.updateTask(id, change)); }
export async function deleteTaskAction(id: string) { return refreshed(service.deleteTask(id)); }
