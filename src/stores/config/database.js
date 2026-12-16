import { CosmosClient } from '@azure/cosmos'
import { InteractiveBrowserCredential } from '@azure/identity'
import { login, cosmos } from './config'

export const credential = new InteractiveBrowserCredential(login)
const client = new CosmosClient({
  endpoint: cosmos.endpoint,
  aadCredentials: credential,
  retryOptions: { maxRetryAttemptCount: 0 },
})
export const database = client.database(cosmos.databaseId)
export const statusOf = error => Number(error?.statusCode ?? error?.code)
