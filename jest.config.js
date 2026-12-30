process.env.FORCE_COLOR=0;

module.exports = {
  testEnvironment: 'node',
  roots: ['packages'],
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],
  coverageDirectory: './coverage/',
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname',
  ],
}
