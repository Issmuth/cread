import { demoAccount, offersGoogleSignIn } from './providers';

describe('Sign-in options of a build (launch tasks 3.3, 3.6)', () => {
  it('shows Google with the Mock_Backend, and against the Cread_API only with a Web client ID', () => {
    expect(offersGoogleSignIn({ backend: 'mock' })).toBe(true);
    expect(offersGoogleSignIn({ backend: 'http' })).toBe(false);
    expect(offersGoogleSignIn({ backend: 'http', googleWebClientId: '  ' })).toBe(false);
    expect(offersGoogleSignIn({ backend: 'http', googleWebClientId: 'web.apps.googleusercontent.com' })).toBe(true);
  });

  it('offers the demo only with both of its credentials', () => {
    expect(demoAccount({})).toBeNull();
    expect(demoAccount({ demoEmail: 'corvid@mail.example' })).toBeNull();
    expect(demoAccount({ demoEmail: ' corvid@mail.example ', demoPassword: 'pw' })).toEqual({ email: 'corvid@mail.example', password: 'pw' });
  });
});
