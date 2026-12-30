// @ts-check
import Shipit from '../../packages/shipit-cli/lib/index.mjs';

export default Shipit.defineConfig(shipit => {
  shipit.initConfig({
    local: {
      servers: [],
    },
  })

  shipit.task('hello', async () => {
    await shipit.local('echo "Hello from Shipit"')
  })
})
