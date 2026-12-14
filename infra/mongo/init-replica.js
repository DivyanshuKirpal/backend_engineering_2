// The mongo container's healthcheck runs this with mongosh every few seconds.
//
// The first time, the replica set doesn't exist yet: rs.status() fails, so the
// set rs0 is created with one member, mongo:27017, the name the api container
// reaches this one by. A replica set, even of one member, is what lets MongoDB
// run multi-document transactions (F13), and Atlas is one too.
//
// It prints whether the set is ready and exits 0 only once this member is the
// PRIMARY, so Compose counts the container healthy only when it takes writes.

let member = null;
try {
  member = rs.status().members.find((m) => m.self) ?? null;
} catch (err) {
  // NotYetInitialized: no replica set configuration yet
  print(`rs0: not initiated (${err.codeName ?? err.message}); initiating with mongo:27017`);
  rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'mongo:27017' }] });
}

if (member?.stateStr === 'PRIMARY') {
  print('rs0: ready, mongo:27017 is PRIMARY');
  quit(0);
}
print(`rs0: not ready yet (${member?.stateStr ?? 'starting'})`);
quit(1);
