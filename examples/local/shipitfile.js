module.exports = shipit => {
  shipit.initConfig({
    local: {
      servers: [],
    },
  })

  shipit.task('hello', async () => {
    await shipit.local('echo "Hello from Shipit"')
  })
}
