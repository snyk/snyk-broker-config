import {
  supportsMultipleProfiles,
  validateOptionalIntegrationIdInput,
} from '../../src/command-helpers/connections/multiple-profiles'
import {expect} from 'chai'

describe('supportsMultipleProfiles', () => {
  it('is true for a type that supports multiple profiles', () => {
    expect(supportsMultipleProfiles('ecr')).to.be.true
  })

  it('is false for a type with a single integration per Org', () => {
    // An Org holds one github integration, so there is nothing to disambiguate
    // and the guided flow should not ask for an integration id.
    expect(supportsMultipleProfiles('github')).to.be.false
  })

  it('is false for an unknown type', () => {
    expect(supportsMultipleProfiles('not-a-real-type')).to.be.false
  })

  it('covers every type currently listed in the default config', () => {
    const multipleProfileTypes = [
      'acr',
      'artifactory-cr',
      'digitalocean-cr',
      'docker-hub',
      'ecr',
      'gcr',
      'github-cr',
      'gitlab-cr',
      'google-artifact-cr',
      'harbor-cr',
      'nexus-cr',
      'quay-cr',
    ]
    for (const type of multipleProfileTypes) {
      expect(supportsMultipleProfiles(type), type).to.be.true
    }
  })

  it('takes the supported list as an override', () => {
    expect(supportsMultipleProfiles('github', ['github'])).to.be.true
    expect(supportsMultipleProfiles('ecr', [])).to.be.false
  })
})

describe('validateOptionalIntegrationIdInput', () => {
  it('accepts blank input and trimmed UUIDs, but rejects malformed nonblank input', () => {
    const integrationId = '3a7c1ab9-8914-4f39-a8c0-5752af653a8a'
    expect(validateOptionalIntegrationIdInput('')).to.equal(true)
    expect(validateOptionalIntegrationIdInput('   ')).to.equal(true)
    expect(validateOptionalIntegrationIdInput(`  ${integrationId}  `)).to.equal(true)
    expect(validateOptionalIntegrationIdInput('not-a-uuid')).to.equal('Please enter a valid UUID or leave blank.')
  })
})
