import utils from 'shipit-utils'
import logTask from './log'
import fetchTask from '../deploy/fetch'
import { DeployShipit } from '../../types'

/**
 * Pending task.
 * - deploy:fetch
 * - pending:log
 */
export default (shipit: DeployShipit) => {
  logTask(shipit)
  fetchTask(shipit)
  utils.registerTask(shipit, 'pending', ['deploy:fetch', 'pending:log'])
}
