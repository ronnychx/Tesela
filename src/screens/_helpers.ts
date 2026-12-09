import { Goal } from '../types';
import { shortDate } from '../dates';

export * from '../dates';

export const periodLabelSafe = (g: Goal) =>
  g.period === 'week' ? 'semanal' : g.period === 'month' ? 'mensual' : g.deadline ? `fecha límite ${shortDate(g.deadline)}` : 'fecha límite';
