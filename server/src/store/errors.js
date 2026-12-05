export class RevisionConflict extends Error {
  constructor(state) {
    super("revision_conflict");
    this.name = "RevisionConflict";
    this.state = state;
  }
}
