/**
 * API request and response type definitions
 * Based on Zapier Store API patterns
 */

import { JsonSerializable } from './client-types';

/**
 * HTTP request options
 */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: string;
  params?: Record<string, any>;
  headers?: Record<string, string>;
}

/**
 * Zapier API action types for PATCH requests
 */
export type ZapierApiAction =
  | 'increment_by'
  | 'list_push'
  | 'list_pop'
  | 'set_child_value'
  | 'remove_child_value'
  | 'set_value_if';

/**
 * Base structure for Zapier API action requests
 */
export interface ZapierApiRequest {
  action: ZapierApiAction;
  data: Record<string, any>;
}

/**
 * Specific action request types
 */
export interface IncrementByRequest extends ZapierApiRequest {
  action: 'increment_by';
  data: {
    key: string;
    amount: number;
  };
}

export interface ListPushRequest extends ZapierApiRequest {
  action: 'list_push';
  data: {
    key: string;
    value: JsonSerializable;
    location: 'head' | 'tail';
  };
}

export interface ListPopRequest extends ZapierApiRequest {
  action: 'list_pop';
  data: {
    key: string;
    location: 'head' | 'tail';
    default?: JsonSerializable;
  };
}

export interface SetChildValueRequest extends ZapierApiRequest {
  action: 'set_child_value';
  data: {
    key: string;
    values: Record<string, JsonSerializable>;
  };
}

export interface RemoveChildValueRequest extends ZapierApiRequest {
  action: 'remove_child_value';
  data: {
    key: string;
    keys: string[];
  };
}

export interface SetValueIfRequest extends ZapierApiRequest {
  action: 'set_value_if';
  data: {
    key: string;
    value: JsonSerializable;
    previous_value?: JsonSerializable;
  };
}

/**
 * Union type for all action requests
 */
export type ZapierApiActionRequest =
  | IncrementByRequest
  | ListPushRequest
  | ListPopRequest
  | SetChildValueRequest
  | RemoveChildValueRequest
  | SetValueIfRequest;

/**
 * API error response structure
 */
export interface ApiErrorResponse {
  error: string;
}

/**
 * Internal API layer interface
 */
export interface ApiLayer {
  request(options: RequestOptions): Promise<any>;
}
