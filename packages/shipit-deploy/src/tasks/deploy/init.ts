import utils from 'shipit-utils'
import extendShipit from '../../extendShipit'
import { DeployShipit } from '../../types'

/**
 * Init task.
 * - Emit deploy event.
 */
const initTask = (shipit: DeployShipit) => {
  utils.registerTask(shipit, 'deploy:init', () => {
    extendShipit(shipit)
    shipit.emit('deploy')
  })
}

export default initTask
