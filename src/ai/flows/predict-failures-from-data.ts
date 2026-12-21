'use server';

/**
 * @fileOverview Predicts likely failure candidates based on equipment runtime data.
 *
 * - predictFailuresFromData - A function that handles the prediction of failure candidates.
 * - PredictFailuresFromDataInput - The input type for the predictFailuresFromData function.
 * - PredictFailuresFromDataOutput - The return type for the predictFailuresFromData function.
 */

import {ai} from '@/ai/genkit';
import { requireEnabledTool } from '@/lib/tool-availability-server';
import {z} from 'genkit';

const PredictFailuresFromDataInputSchema = z.object({
  equipmentData: z
    .string()
    .describe(
      'Equipment runtime data, which should be in a tabular format such as CSV or similar. Include headers in the data.'
    ),
});
export type PredictFailuresFromDataInput = z.infer<typeof PredictFailuresFromDataInputSchema>;

const PredictFailuresFromDataOutputSchema = z.object({
  likelyFailureCandidates: z
    .string()
    .describe(
      'A list of equipment IDs most likely to fail, ordered from most to least likely, with a reason for each prediction.'
    ),
});
export type PredictFailuresFromDataOutput = z.infer<typeof PredictFailuresFromDataOutputSchema>;

export async function predictFailuresFromData(
  input: PredictFailuresFromDataInput, token?: string
): Promise<PredictFailuresFromDataOutput> {
  await requireEnabledTool('predictive-maintenance', token);
  return predictFailuresFromDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'predictFailuresFromDataPrompt',
  input: {schema: PredictFailuresFromDataInputSchema},
  output: {schema: PredictFailuresFromDataOutputSchema},
  prompt: `You are an expert maintenance engineer specializing in predicting equipment failures based on runtime data.

  Analyze the provided equipment runtime data to identify equipment that is most likely to fail. Provide a list of equipment IDs, ordered from most to least likely to fail. Include a reason for each prediction.

  Here is the equipment runtime data:
  {{equipmentData}}`,
});

const predictFailuresFromDataFlow = ai.defineFlow(
  {
    name: 'predictFailuresFromDataFlow',
    inputSchema: PredictFailuresFromDataInputSchema,
    outputSchema: PredictFailuresFromDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
