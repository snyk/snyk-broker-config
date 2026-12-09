import {captureOutput} from '@oclif/test'
import {expect} from 'chai'
import {stdin as fstdin} from 'mock-stdin'
import nock from 'nock'

import Connections from '../../../src/commands/workflows/connections/integrate'
import {ApiError} from '../../../src/utils/errors'
import {sendScenario} from '../../test-utils/stdin-utils'

describe('connections integrate workflow - multiple-profile connection type', () => {
  let stdin: ReturnType<typeof fstdin>
  const tenantId = '00000000-0000-0000-0000-0000000000aa'
  const installId = '00000000-0000-0000-0000-0000000000ab'
  const deploymentId = '00000000-0000-0000-0000-0000000000ac'
  const connectionId = '00000000-0000-0000-0000-0000000000bb'
  const orgId = '3a7c1ab9-8914-4f39-a8c0-5752af653a90'
  const integrationId = '3a7c1ab9-8914-4f39-a8c0-5752af653a91'
  const apiPath = `/rest/tenants/${tenantId}/brokers/connections/${connectionId}/orgs/${orgId}/integration`

  const newCommand = (type = 'ecr') => {
    // @ts-ignore
    const cfg: Config = {}
    const command = new Connections([], cfg)
    // The selection steps are covered by the other integrate tests; stub them so
    // this test controls the connection type.
    command.setupFlow = async () => ({installId, tenantId}) as any
    command.selectDeployment = async () => deploymentId
    command.selectConnection = async () => ({id: connectionId, type, name: `${type}-conn`})
    return command
  }

  beforeEach(() => {
    stdin = fstdin()
    process.env.SNYK_TOKEN = 'dummy'
  })

  afterEach(() => {
    nock.cleanAll()
    stdin.restore()
    delete process.env.SNYK_TOKEN
  })

  it('sends an explicit integration ID in the body', async () => {
    let capturedBody: unknown
    const scope = nock('https://api.snyk.io')
      .post(apiPath, (body) => {
        capturedBody = body
        return true
      })
      .query(true)
      .reply(201, {
        data: {id: integrationId, integration_type: 'ecr', org_id: orgId, type: 'broker_integration'},
        jsonapi: {version: '1.0'},
        links: {},
      })

    const {stderr, error} = await captureOutput(
      async () => {
        sendScenario(stdin, [orgId, `  ${integrationId}  `])
        return newCommand().run()
      },
      {print: false},
    )

    expect(error).to.be.undefined
    expect(capturedBody).to.deep.equal({data: {type: 'ecr', integration_id: integrationId}})
    expect(stderr).to.contain(`integrated with integration ${integrationId} on Org ${orgId}.`)
    scope.done()
  })

  it('accepts a blank ID and leaves resolution to HPS', async () => {
    let capturedBody: unknown
    const scope = nock('https://api.snyk.io')
      .post(apiPath, (body) => {
        capturedBody = body
        return true
      })
      .query(true)
      .reply(201, {data: {id: integrationId, integration_type: 'ecr', org_id: orgId, type: 'broker_integration'}})

    const {error} = await captureOutput(
      async () => {
        sendScenario(stdin, [orgId, ''])
        return newCommand().run()
      },
      {print: false},
    )

    expect(error).to.be.undefined
    expect(capturedBody).to.deep.equal({data: {type: 'ecr'}})
    scope.done()
  })

  for (const {scenario, input, detail} of [
    {scenario: 'ambiguity', input: '', detail: 'Multiple integrations of type ecr exist; provide integration_id'},
    {scenario: 'binding conflict', input: integrationId, detail: 'Another profile is already bound to this connection'},
  ]) {
    it(`propagates HPS ${scenario} errors`, async () => {
      let capturedBody: unknown
      const scope = nock('https://api.snyk.io')
        .post(apiPath, (body) => {
          capturedBody = body
          return true
        })
        .query(true)
        .reply(400, {errors: [{status: '400', detail}]})

      const {error, stderr} = await captureOutput(
        async () => {
          sendScenario(stdin, [orgId, input])
          return newCommand().run()
        },
        {print: false},
      )

      expect(error).to.be.instanceOf(ApiError)
      expect(error?.message).to.contain(detail)
      expect(stderr).not.to.contain('Connection Integrate Workflow completed.')
      expect(capturedBody).to.deep.equal({data: {type: 'ecr', ...(input ? {integration_id: integrationId} : {})}})
      scope.done()
    })
  }

  it('does not ask for an ID for a type without multi-profile support', async () => {
    let capturedBody: unknown
    const scope = nock('https://api.snyk.io')
      .post(apiPath, (body) => {
        capturedBody = body
        return true
      })
      .query(true)
      .reply(201, {data: {id: integrationId, integration_type: 'github', org_id: orgId, type: 'broker_integration'}})

    const {stdout, error} = await captureOutput(
      async () => {
        sendScenario(stdin, [orgId])
        return newCommand('github').run()
      },
      {print: false},
    )

    expect(error).to.be.undefined
    expect(stdout).not.to.contain('Enter an existing Integration ID')
    expect(capturedBody).to.deep.equal({data: {type: 'github'}})
    scope.done()
  })
})
