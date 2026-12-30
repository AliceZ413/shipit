import utils from 'shipit-utils'
import extendShipit from '../../extendShipit'
import { DeployShipit } from '../../types'

/**
 * Finish task.
 * - Emit an event "deployed".
 */

const finishTask = (shipit: DeployShipit) => {
  utils.registerTask(shipit, 'deploy:finish', () => {
    extendShipit(shipit)
    shipit.emit('deployed')
  })
}

export default finishTask
