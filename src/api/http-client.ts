/**
 * Centralized HTTP client for Zapier Store API
 * Follows Zapier's proven API function pattern
 */

import { RequestOptions, ApiLayer } from '../types';
import { JsonSerializable } from '../types';
import {
  ZAPIER_STORE_BASE_URL,
  buildUrl,
  buildRequestOptions,
} from './request-builder';

/**
 * Creates a centralized API layer function bound to a secret
 * Mimics Zapier's internal api function pattern from StoreClientInspection.txt
 *
 * @param secret - Zapier Store secret for authentication
 * @param baseUrl - Optional custom base URL (defaults to Zapier Store API)
 * @returns API layer function for making requests
 */
export function createApiLayer(secret: string, baseUrl?: string): ApiLayer {
  /**
   * Makes HTTP requests to Zapier Store API
   *
   * @param options - Request options
   * @returns Promise resolving to response data
   */
  async function request(
    options: RequestOptions = {}
  ): Promise<JsonSerializable> {
    const { params, ...requestOptions } = options;

    // Build complete URL with query parameters
    const effectiveBaseUrl = baseUrl || ZAPIER_STORE_BASE_URL;
    const url = buildUrl(effectiveBaseUrl, params);

    // Build request options with authentication
    const fetchOptions = buildRequestOptions(secret, requestOptions);

    try {
      // Make the request using global fetch
      const response = await fetch(url, fetchOptions);

      // Parse JSON response
      const json = (await response.json()) as
        | JsonSerializable
        | { error?: string };

      // Handle API errors (following Zapier's pattern)
      if (
        typeof json === 'object' &&
        json !== null &&
        !Array.isArray(json) &&
        'error' in json &&
        json.error &&
        response.status >= 400
      ) {
        const errorMessage =
          typeof json.error === 'string' ? json.error : 'Unknown API error';
        console.error(
          `ZapierStoreClient API Error (${response.status}):`,
          errorMessage
        );
        throw new Error(errorMessage);
      }

      return json as JsonSerializable;
    } catch (error) {
      // Re-throw API errors with additional context
      if (error instanceof Error) {
        console.error('ZapierStoreClient Request Error:', error.message);

        // Provide helpful guidance for CORS errors
        if (
          error.message.includes('Failed to fetch') ||
          error.message.includes('CORS')
        ) {
          const corsGuidance = `
CORS Error Detected: The Zapier Store API is blocking requests from this origin.
Solutions:
1. Use localhost for development (http://localhost:3000)
2. Use server-side rendering or Node.js environment
3. Set up a proxy server to bypass CORS
4. Contact Zapier support for domain whitelisting

See documentation: https://github.com/your-repo#cors-limitations
          `.trim();
          console.error('ZapierStoreClient CORS Guidance:', corsGuidance);
        }

        throw error;
      }

      // Handle unexpected errors
      console.error('ZapierStoreClient Unexpected Error:', error);
      throw new Error('Unexpected error during API request');
    }
  }

  return { request };
}

/**
 * Utility function that returns undefined (used in Zapier's pattern)
 * Used for operations that should return void
 */
export function returnUndefined(): undefined {
  return undefined;
}
