import {input} from '@inquirer/prompts'
import {getConfig} from '../../config/config.js'
import {isValidUUID} from '../../utils/validation.js'

/**
 * Whether an Org can hold more than one integration of this Connection type.
 *
 * Only these types need a prompt to select among existing integrations.
 * The server is authoritative either way — this only decides whether it is
 * worth asking.
 */
export const supportsMultipleProfiles = (
  connectionType: string,
  supportedTypes: string[] = getConfig().MULTIPLE_PROFILE_CONNECTION_TYPES,
): boolean => supportedTypes.includes(connectionType)

export const integrationIdPromptMessage =
  'Enter an existing Integration ID (optional). Blank lets Snyk create or bind a matching profile; a sole match may be reassigned from another connection. Multiple matches require an ID.'

export const validateOptionalIntegrationIdInput = (value: string): true | string =>
  value.trim() === '' || isValidUUID(value.trim()) ? true : 'Please enter a valid UUID or leave blank.'

/**
 * Asks for an optional Integration ID when the type supports multiple profiles.
 * Returns undefined for blank input or for types without multi-profile support.
 */
export const promptForIntegrationId = async (
  connectionType: string,
  message: string = integrationIdPromptMessage,
): Promise<string | undefined> => {
  if (!supportsMultipleProfiles(connectionType)) {
    return undefined
  }

  const answer = await input({
    message,
    validate: validateOptionalIntegrationIdInput,
  })
  return answer.trim() || undefined
}
