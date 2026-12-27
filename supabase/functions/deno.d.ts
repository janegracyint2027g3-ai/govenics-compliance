// Ambient Deno & Supabase Edge Function type declarations for IDE TypeScript compatibility
// Ignored by Deno runtime at deploy time while eliminating VS Code TS2304 / TS2307 squigglies.

declare namespace Deno {
  export const env: {
    get(key: string): string | undefined;
    toObject(): Record<string, string>;
  };
  export function serve(handler: (req: Request) => Response | Promise<Response>): void;
}

declare module "https://esm.sh/@supabase/supabase-js@2" {
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: Record<string, unknown>
  ): {
    from(table: string): {
      insert(values: Record<string, unknown> | Array<Record<string, unknown>>): Promise<{ data: unknown; error: unknown }>;
      select(columns?: string): Promise<{ data: unknown; error: unknown }>;
      upsert(values: Record<string, unknown> | Array<Record<string, unknown>>, opts?: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
    };
  };
}
