import type { Config } from 'jest';

const config: Config = {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  transform: {'^.+\\.(t|j)s$': 'ts-jest',},
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: {'^src/(.*)$': '<rootDir>/src/$1',},
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  transformIgnorePatterns: ['node_modules/(?!(jose)/)'],
};

export default config;