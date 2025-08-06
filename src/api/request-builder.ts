/**
 * Request building utilities for Zapier Store API
 * Handles URL construction and parameter serialization
 */

import { RequestOptions } from '../types';

/**
 * Base URL for Zapier Store API
 */
export const ZAPIER_STORE_BASE_URL = 'https://store.zapier.com/api/records';

/**
 * Builds query string from parameters object
 *
 * @param params - Parameters to serialize
 * @returns URL-encoded query string
 */
export function buildQueryString(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      // Handle array parameters (like key: ['key1', 'key2'])
      value.forEach((item) => {
        searchParams.append(`${key}[]`, String(item));
      });
    } else if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  });

  return searchParams.toString();
}

/**
 * Builds complete URL with query parameters
 *
 * @param baseUrl - Base URL
 * @param params - Query parameters
 * @returns Complete URL with query string
 */
export function buildUrl(
  baseUrl: string,
  params?: Record<string, any>
): string {
  if (!params || Object.keys(params).length === 0) {
    return baseUrl;
  }

  const queryString = buildQueryString(params);
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

/**
 * Builds request options with authentication header
 *
 * @param secret - Zapier Store secret
 * @param options - Additional request options
 * @returns Complete request options with authentication
 */
export function buildRequestOptions(
  secret: string,
  options: RequestOptions = {}
): RequestInit {
  const headers = {
    'Content-Type': 'application/json',
    'X-Secret': secret,
    ...options.headers,
  };

  const requestOptions: RequestInit = {
    method: options.method || 'GET',
    headers,
  };

  if (options.body) {
    requestOptions.body = options.body;
  }

  return requestOptions;
}
