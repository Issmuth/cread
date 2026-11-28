import { backendConfig } from './backendConfig';

describe('backendConfig (backend Requirement 36.2)', () => {
  it('keeps the Mock_Backend unless http is chosen with an API URL', () => {
    expect(backendConfig({})).toEqual({ kind: 'mock' });
    expect(backendConfig({ backend: 'mock', apiUrl: 'https://api.example' })).toEqual({ kind: 'mock' });
    expect(backendConfig({ backend: 'http' })).toEqual({ kind: 'mock' });
    expect(backendConfig({ backend: 'http', apiUrl: '  ' })).toEqual({ kind: 'mock' });
  });

  it('uses the Cread_API with the build’s commit, trimming the URL', () => {
    expect(backendConfig({ backend: 'http', apiUrl: 'https://api.example/', coreCommit: 'abc1234' })).toEqual({
      kind: 'http',
      apiUrl: 'https://api.example',
      coreCommit: 'abc1234',
    });
    expect(backendConfig({ backend: 'http', apiUrl: 'https://api.example' })).toMatchObject({ coreCommit: 'dev' });
  });

  it('reads the build’s environment by default', () => {
    expect(backendConfig().kind).toBe(process.env.EXPO_PUBLIC_BACKEND === 'http' && process.env.EXPO_PUBLIC_API_URL ? 'http' : 'mock');
  });
});
