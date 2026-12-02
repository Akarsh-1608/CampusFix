import * as analyticsRepository from '../repositories/analyticsRepository.js';

export async function getOverview(days) {
  return analyticsRepository.getOverviewAnalytics(days);
}

export async function getCategories() {
  return analyticsRepository.getCategoryAnalytics();
}

export async function getResolutionTime(days) {
  return analyticsRepository.getResolutionTimeAnalytics(days);
}
