import { backendConfig, STAGING_API_URL } from './backendConfig';

describe('backendConfig (backend Requirement 36.2)', () => {
  it('talks to the Cread_API unless a development build asks for the Mock_Backend', () => {
    expect(backendConfig({}, true)).toEqual({ kind: 'http', apiUrl: STAGING_API_URL, coreCommit: 'dev' });
    expect(backendConfig({ backend: 'mock' }, true)).toEqual({ kind: 'mock' });
    expect(backendConfig({ backend: 'http', apiUrl: '  ' }, true)).toMatchObject({ kind: 'http', apiUrl: STAGING_API_URL });
  });

  it('never falls back to the Mock_Backend in a release build', () => {
    expect(backendConfig({ backend: 'mock' }, false)).toMatchObject({ kind: 'http', apiUrl: STAGING_API_URL });
    expect(backendConfig({}, false).kind).toBe('http');
  });

  it('uses the Cread_API with the build’s commit, trimming the URL', () => {
    expect(backendConfig({ backend: 'http', apiUrl: 'https://api.example/', coreCommit: 'abc1234' }, false)).toEqual({
      kind: 'http',
      apiUrl: 'https://api.example',
      coreCommit: 'abc1234',
    });
    expect(backendConfig({ backend: 'http', apiUrl: 'https://api.example' }, false)).toMatchObject({ coreCommit: 'dev' });
  });
});
