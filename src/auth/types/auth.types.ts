export type User = {
  id: string;
  name: string;
  email: string;
};

export type JwtPayload = {
  sub: string;
  email: string;
};

export type AuthenticatedUser = Pick<User, 'id' | 'email'>;

export type AuthResult = {
  user: User;
  accessToken: string;
};
