import { config } from 'dotenv';
config();

import '@/ai/flows/predict-failures-from-data.ts';
import '@/ai/flows/suggest-failure-modes.ts';