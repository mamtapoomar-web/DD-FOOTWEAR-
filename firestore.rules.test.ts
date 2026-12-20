/**
 * Security TDD Specification for DIVYANSHU – DD FOOTWEAR WORLD Firestore Rules.
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-user Player Read', path: '/players/userA', actor: 'userB', op: 'get', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unauthenticated Write', path: '/players/userA', actor: null, op: 'create', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified Email Spoof', path: '/players/userA', actor: 'userA_unverified', op: 'create', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Identity Spoofing on Create', path: '/players/userA', actor: 'userA', op: 'create', payload: { ownerId: 'userB' }, expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow / Ghost Field', path: '/players/userA', actor: 'userA', op: 'create', payload: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'ID Poisoning', path: `/players/userA/messages/${'x'.repeat(200)}`, actor: 'userA', op: 'create', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Coin Overflow', path: '/players/userA', actor: 'userA', op: 'update', payload: { coins: 999999999 }, expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unbounded Shoe Array', path: '/players/userA', actor: 'userA', op: 'update', payload: { ownedShoeIds: Array(25).fill('dd-aero-pulse') }, expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Invalid Outfit Style', path: '/players/userA', actor: 'userA', op: 'update', payload: { 'character.outfitStyle': 'hacked' }, expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable createdAt Tamper', path: '/players/userA', actor: 'userA', op: 'update', payload: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Fake Client Timestamp', path: '/players/userA', actor: 'userA', op: 'update', payload: { updatedAt: '2099-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket Players Collection List', path: '/players', actor: 'userA', op: 'list', expect: 'PERMISSION_DENIED' },
] as const;
