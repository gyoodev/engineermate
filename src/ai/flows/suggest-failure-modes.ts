'use server';

/**
 * @fileOverview Provides a list of likely failure modes for a given component type.
 *
 * - suggestFailureModes - A function that suggests failure modes for a component.
 * - SuggestFailureModesInput - The input type for the suggestFailureModes function.
 * - SuggestFailureModesOutput - The return type for the suggestFailureModes function.
 */

import {ai} from '@/ai/genkit';
import { requireEnabledTool } from '@/lib/tool-availability-server';
import {z} from 'genkit';

const SuggestFailureModesInputSchema = z.object({
  componentType: z.string().describe('The type of component to suggest failure modes for (e.g., motor, pump, bearing).'),
  runtimeHours: z.number().optional().describe('The average runtime hours of this component type.'),
});

export type SuggestFailureModesInput = z.infer<typeof SuggestFailureModesInputSchema>;

const SuggestFailureModesOutputSchema = z.object({
  failureModes: z.array(z.string()).describe('A list of likely failure modes for the given component type.'),
});

export type SuggestFailureModesOutput = z.infer<typeof SuggestFailureModesOutputSchema>;

export async function suggestFailureModes(input: SuggestFailureModesInput, token?: string): Promise<SuggestFailureModesOutput> {
  await requireEnabledTool('predictive-maintenance', token);
  return suggestFailureModesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestFailureModesPrompt',
  input: {schema: SuggestFailureModesInputSchema},
  output: {schema: SuggestFailureModesOutputSchema},
  prompt: `You are an expert maintenance engineer. You suggest likely failure modes for different types of mechanical components. Consider the typical runtime hours of the component.

Component Type: {{{componentType}}}
Runtime Hours: {{{runtimeHours}}}

Suggest at least three likely failure modes for this component:

Failure Modes:
`,
});

const suggestFailureModesFlow = ai.defineFlow(
  {
    name: 'suggestFailureModesFlow',
    inputSchema: SuggestFailureModesInputSchema,
    outputSchema: SuggestFailureModesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
