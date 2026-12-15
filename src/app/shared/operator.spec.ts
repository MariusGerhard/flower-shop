import { missingOperatorFields } from './operator';

describe('missingOperatorFields', () => {
  it('lists missing required fields, the address is optional', () => {
    expect(missingOperatorFields({ name: 'A', street: '', city: '', country: '', email: ' ' })).toEqual(['email']);
  });
});
