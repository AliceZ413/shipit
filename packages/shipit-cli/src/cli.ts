/* eslint-disable no-console */
import chalk from 'chalk'
import interpret from 'interpret'
import v8flags from 'v8flags'
import Liftoff from 'liftoff'
import program from 'commander'
import Shipit from './Shipit'
import pkg from '../package.json'

function exit(code: number) {
  const stdout = process.stdout as NodeJS.WriteStream & { bufferSize?: number }
  if (process.platform === 'win32' && stdout.bufferSize) {
    process.stdout.once('drain', () => {
      process.exit(code)
    })
    return
  }

  process.exit(code)
}

program
  .version(pkg.version)
  .allowUnknownOption()
  .usage('<environment> <tasks...>')
  .option('--shipitfile <file>', 'Specify a custom shipitfile to use')
  .option('--require <files...>', 'Script required before launching Shipit')
  .option('--tasks', 'List available tasks')
  .option('--environments', 'List available environments')

program.parse(process.argv)

if (!process.argv.slice(2).length) {
  program.help()
}

function logTasks(shipit: Shipit) {
  console.log(
    Object.keys(shipit.tasks)
      .join('\n')
      .trim(),
  )
}

function logEnvironments(shipit: Shipit) {
  console.log(
    Object.keys(shipit.globalConfig)
      .join('\n')
      .trim(),
  )
}

interface LiftoffEnv {
  configPath?: string
}

async function asyncInvoke(env: LiftoffEnv) {
  if (!env.configPath) {
    console.error(chalk.red('shipitfile not found'))
    exit(1)
    return
  }

  const [environment, ...tasks] = program.args

  const shipit = new Shipit({ environment })

  try {
    /* eslint-disable global-require, import/no-dynamic-require */
    const module = require(env.configPath)
    /* eslint-enable global-require, import/no-dynamic-require */
    const initialize =
      typeof module.default === 'function' ? module.default : module
    await initialize(shipit)
  } catch (error) {
    console.error(chalk.red('Could not load async config'))
    throw error
  }

  const cliOptions = program as typeof program & {
    tasks?: boolean
    environments?: boolean
    shipitfile?: string
    require?: string[]
  }

  if (cliOptions.tasks === true) {
    logTasks(shipit)
  } else if (cliOptions.environments === true) {
    logEnvironments(shipit)
  } else {
    // Run the 'default' task if no task is specified
    const runTasks = tasks.length === 0 ? ['default'] : tasks

    shipit.initialize()

    shipit.on('task_err', () => exit(1))
    shipit.on('task_not_found', () => exit(1))

    shipit.start(runTasks)
  }
}

function invoke(env: LiftoffEnv) {
  asyncInvoke(env).catch(error => {
    setTimeout(() => {
      throw error
    })
  })
}

const cliOptions = program as typeof program & {
  shipitfile?: string
  require?: string[]
}

const cli = new Liftoff({
  name: 'shipit',
  extensions: interpret.jsVariants,
  v8flags,
})
cli.launch(
  {
    configPath: cliOptions.shipitfile,
    require: cliOptions.require,
  },
  invoke,
)
