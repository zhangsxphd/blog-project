export class UserRepository {
  constructor(database) {
    this.database = database;
  }

  findById(id) {
    return this.database.get(
      `
        SELECT
          id,
          username,
          password_hash AS passwordHash,
          salt,
          role,
          created_at AS createdAt
        FROM users
        WHERE id = $id
      `,
      { $id: id },
    );
  }

  findByUsername(username) {
    return this.database.get(
      `
        SELECT
          id,
          username,
          password_hash AS passwordHash,
          salt,
          role,
          created_at AS createdAt
        FROM users
        WHERE username = $username
      `,
      { $username: username },
    );
  }

  create({ username, passwordHash, salt, role = 'user' }) {
    const createdAt = new Date().toISOString();

    return this.database.transaction((transaction) => {
      transaction.run(
        `
          INSERT INTO users (username, password_hash, salt, role, created_at)
          VALUES ($username, $passwordHash, $salt, $role, $createdAt)
        `,
        {
          $username: username,
          $passwordHash: passwordHash,
          $salt: salt,
          $role: role,
          $createdAt: createdAt,
        },
      );

      const row = transaction.get('SELECT last_insert_rowid() AS id');
      return this.findById(row.id);
    });
  }
}
