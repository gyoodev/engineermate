import { z } from "zod";

export const defaultSupportEmail = "support@engineermate.com";
const heading = z.string().trim().max(100);
const description = z.string().trim().max(500);

// Empty overrides keep the visitor's translated defaults.
export const contactChannelsSchema = z.object({
  directSupport: heading,
  directSupportDesc: description,
  emailLabel: heading,
  supportEmail: z.string().trim().max(254).pipe(z.union([z.literal(""), z.string().email()])),
  slaLabel: heading,
  slaDesc: description,
  privacyLabel: heading,
  privacyDesc: description,
});

export type ContactChannels = z.infer<typeof contactChannelsSchema>;

export function readContactChannels(value?: Partial<ContactChannels> | null): ContactChannels {
  const fields = contactChannelsSchema.shape;
  const channels = {} as ContactChannels;
  for (const key of Object.keys(fields) as (keyof ContactChannels)[]) {
    const result = fields[key].safeParse(value?.[key]);
    channels[key] = result.success ? result.data : "";
  }
  return channels;
}
