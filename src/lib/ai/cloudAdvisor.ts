import { backend } from '@backend'
import type { Advisor } from './types'

export const cloudAdvisor: Advisor = {
  ask(payload) {
    return backend.askCloudAdvisor(payload)
  },
}
