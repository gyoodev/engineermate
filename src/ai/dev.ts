'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/predict-failures-from-data.ts';
import '@/ai/flows/suggest-failure-modes.ts';
import '@/ai/flows/recognize-part-flow.ts';
import '@/ai/flows/create-checkout-flow.ts';
