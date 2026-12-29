'use client';

import { modelLook, modelOf, SAMPLE_INVITATION, type InvitationModel } from '@ruang-digital/business';
import { InvitationView } from './InvitationView';
import { SAMPLE_PHOTOS } from './samples';

/** A real invitation inside a drawn phone. It opens by itself and takes no clicks. */
export default function LivePhone({ model }: { model: InvitationModel }) {
  return <span className="folder-live"><InvitationView data={{ ...SAMPLE_INVITATION, look: modelLook(model) }} model={model} marked={modelOf(model).free} photos={SAMPLE_PHOTOS[model]} preview play /></span>;
}
