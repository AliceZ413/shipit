import utils from 'shipit-utils'
import chalk from 'chalk'
import extendShipit from '../../extendShipit'
import { DeployShipit } from '../../types'

/**
 * Log task.
 */
const logTask = (shipit: DeployShipit) => {
  utils.registerTask(shipit, 'pending:log', async () => {
    extendShipit(shipit)
    const commits = await shipit.getPendingCommits()
    const msg = commits
      ? chalk.yellow(chalk.underline('\nPending commits:\n') + commits)
      : chalk.green('\nNo pending commits.')

    shipit.log(msg)
  })
}

export default logTask
