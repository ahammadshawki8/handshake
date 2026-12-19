// Integration run: the real setup code against a dev site (see test-integration/). Creates and deletes real projects.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/test-integration'],
  testMatch: ['**/*.int.test.js'],
  moduleNameMapper: {
    '^@forge/api$': '<rootDir>/test-integration/forge-api-shim.js',
    '^@forge/kvs$': '<rootDir>/test-integration/forge-kvs-shim.js',
    '^@forge/realtime$': '<rootDir>/test-integration/forge-realtime-shim.js',
  },
  transform: { '\\.js$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] }] },
};
