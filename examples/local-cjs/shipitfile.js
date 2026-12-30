// @ts-check
const Shipit = require('../../packages/shipit-cli')

module.exports = Shipit.defineConfig(shipit => {
  shipit.initConfig({
    local: {
      servers: [],
    },
  })

  shipit.task('hello', async () => {
    await shipit.local('echo "Hello from Shipit"')
  })
})
