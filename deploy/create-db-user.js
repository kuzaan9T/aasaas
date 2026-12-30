// Runs once, when the database is first created. The app gets its own user that
// can only use the "aasaas" database, not the administrator account.
db.getSiblingDB("aasaas").createUser({
  user: "aasaas",
  pwd: process.env.APP_DB_PASSWORD,
  roles: [{ role: "readWrite", db: "aasaas" }],
});
