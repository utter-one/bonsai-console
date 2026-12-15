/**
 * patch-contracts.js
 *
 * Applies post-generation patches to src/api/generated/data-contracts.ts.
 *
 * swagger-typescript-api does not correctly translate `nullable: true` combined
 * with `oneOf` into `| null` in TypeScript union types. This script fixes those
 * cases after every codegen run so manual edits are never needed.
 *
 * It also ensures the named MFA interfaces keep existing: the backend's MFA
 * endpoints use inline JSON schemas, so codegen emits anonymous object types —
 * but UI code (ProfileEditModal etc.) imports these types by name. Whether the
 * backend names those schemas is outside our control, so the interfaces are
 * (re-)appended here after every regeneration.
 *
 * To add a new patch, push an entry into the PATCHES array (or an interface
 * into REQUIRED_INTERFACES).
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONTRACT_PATH = resolve(__dirname, '../src/api/generated/data-contracts.ts');

// Each patch is { description, from, to }.
// `from` is matched literally (no regex). Patches are idempotent: if `from`
// is not found the patch is skipped (assumes it was already applied or the
// generated code changed structure).
const PATCHES = [
  {
    description: 'UpdateAgentRequest.ttsSettings — add | null (oneOf + nullable: true)',
    from: `  /** Updated TTS provider-specific settings */
  ttsSettings?:
    | ElevenLabsTtsSettings
    | OpenAiTtsSettings
    | DeepgramTtsSettings
    | CartesiaTtsSettings
    | AzureTtsSettings
    | AmazonPollyTtsSettings
    | SonioxTtsSettings;`,
    to: `  /** Updated TTS provider-specific settings */
  ttsSettings?:
    | ElevenLabsTtsSettings
    | OpenAiTtsSettings
    | DeepgramTtsSettings
    | CartesiaTtsSettings
    | AzureTtsSettings
    | AmazonPollyTtsSettings
    | SonioxTtsSettings
    | null;`,
  },
];

// Named types for endpoints whose OpenAPI schemas are inline (anonymous in
// codegen). Appended at the end of data-contracts.ts unless the generator
// already emitted them (i.e. the backend named the schemas). Idempotent.
const REQUIRED_INTERFACES = [
  {
    name: 'MfaVerifyRequest',
    declaration: `export interface MfaVerifyRequest {
  /**
   * Short-lived JWT from the login MFA challenge (type: mfa)
   * @minLength 1
   */
  mfaToken: string;
  /**
   * 6-digit TOTP code, or a single-use recovery code
   * @minLength 1
   */
  code: string;
}`,
  },
  {
    name: 'MfaSetupRequest',
    declaration: `export interface MfaSetupRequest {
  /**
   * Current operator password (re-verified before a TOTP secret is generated)
   * @minLength 1
   */
  password: string;
}`,
  },
  {
    name: 'MfaSetupResponse',
    declaration: `export interface MfaSetupResponse {
  /** otpauth:// TOTP URI for provisioning the authenticator app */
  otpauthUrl: string;
  /** Base32 TOTP secret for manual entry (encrypted at rest server-side) */
  secret: string;
  /** PNG QR code of the otpauth URI as a data: URL */
  qrDataUrl: string;
}`,
  },
  {
    name: 'MfaConfirmRequest',
    declaration: `export interface MfaConfirmRequest {
  /**
   * 6-digit TOTP code from the authenticator app
   * @minLength 1
   */
  code: string;
}`,
  },
  {
    name: 'MfaConfirmResponse',
    declaration: `export interface MfaConfirmResponse {
  /** Ten single-use recovery codes — shown only once, store them safely */
  recoveryCodes: string[];
}`,
  },
  {
    name: 'MfaDisableRequest',
    declaration: `export interface MfaDisableRequest {
  /**
   * Current operator password
   * @minLength 1
   */
  password?: string;
  /**
   * 6-digit TOTP code or an unused recovery code
   * @minLength 1
   */
  code?: string;
}`,
  },
  {
    name: 'ResetMfaResponse',
    declaration: `export interface ResetMfaResponse {
  /** Operator whose two-factor authentication was reset */
  operatorId: string;
  /** True when two-factor authentication was active and has been cleared */
  mfaDisabled: boolean;
  /** New credential version — outstanding refresh tokens of this operator are now rejected */
  credentialVersion: number;
}`,
  },
];

let source = readFileSync(CONTRACT_PATH, 'utf-8');
let changed = false;

for (const patch of PATCHES) {
  if (source.includes(patch.to)) {
    console.log(`⏭  Already applied: ${patch.description}`);
    continue;
  }
  if (!source.includes(patch.from)) {
    console.warn(`⚠️  Patch target not found (structure may have changed): ${patch.description}`);
    continue;
  }
  source = source.replace(patch.from, patch.to);
  changed = true;
  console.log(`✅ Applied: ${patch.description}`);
}

// Ensure named MFA interfaces exist regardless of whether the backend
// inlines or names those schemas in OpenAPI.
for (const iface of REQUIRED_INTERFACES) {
  if (source.includes(`export interface ${iface.name} {`)) {
    console.log(`⏭  Already generated: ${iface.name}`);
    continue;
  }
  source += `\n${iface.declaration}\n`;
  changed = true;
  console.log(`➕ Appended: ${iface.name}`);
}

if (changed) {
  writeFileSync(CONTRACT_PATH, source, 'utf-8');
  console.log('📝 data-contracts.ts updated.');
} else {
  console.log('✔  No changes needed.');
}
