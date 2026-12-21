
'use server';
/**
 * @fileOverview An AI agent that recognizes and identifies engineering parts from a photo.
 *
 * - recognizePart - A function that handles the part recognition process.
 * - RecognizePartInput - The input type for the recognizePart function.
 * - RecognizePartOutput - The return type for the recognizePart function.
 */

import {ai} from '@/ai/genkit';
import { requireEnabledTool } from '@/lib/tool-availability-server';
import {z} from 'genkit';

const RecognizePartInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of an engineering component, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  description: z.string().optional().describe('Any additional user-provided notes or context about the part.'),
});
export type RecognizePartInput = z.infer<typeof RecognizePartInputSchema>;

const RecognizePartOutputSchema = z.object({
  partName: z.string().describe('The common name or model number of the identified part (e.g., "SKF 6205-2Z Bearing", "Siemens 3RT2026-1BB40 Contactor").'),
  materials: z.string().describe('A brief list of the primary materials the part is likely made from (e.g., "Chrome Steel, Nitrile Rubber", "Copper, Thermoplastic").'),
  partDescription: z.string().describe('A concise, one-to-two sentence description of the part\'s main function and common applications.'),
  manufacturerUrl: z.string().url().optional().describe("The URL for the manufacturer's main website."),
  productUrl: z.string().url().optional().describe('A direct URL to the product page or datasheet, if available.'),
});
export type RecognizePartOutput = z.infer<typeof RecognizePartOutputSchema>;

export async function recognizePart(input: RecognizePartInput, token?: string): Promise<RecognizePartOutput> {
  await requireEnabledTool('part-recognizer', token);
  return recognizePartFlow(input);
}

const prompt = ai.definePrompt({
  name: 'recognizePartPrompt',
  input: {schema: RecognizePartInputSchema},
  output: {schema: RecognizePartOutputSchema},
  prompt: `You are an expert mechanical and electrical engineer with deep knowledge of various industrial components. Your task is to identify a part from an image and a user's description.

Analyze the provided image and description to identify the component. Provide its common name, likely materials, a brief functional description, a link to the manufacturer's website, and a direct link to the product page if you can find one.

User Description: {{{description}}}
Photo: {{media url=photoDataUri}}`,
});

const recognizePartFlow = ai.defineFlow(
  {
    name: 'recognizePartFlow',
    inputSchema: RecognizePartInputSchema,
    outputSchema: RecognizePartOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
