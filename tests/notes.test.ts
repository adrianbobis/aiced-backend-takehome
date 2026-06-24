import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { asUser, asOwner, pool, ALICE, BOB, ACME, GLOBEX } from "./helpers";

describe("notes", () => {
  beforeAll(async () => {
    await asOwner("delete from notes");
    await asOwner(
      "insert into notes (group_id, author_id, body) values ($1, $2, $3), ($4, $5, $6)",
      [ACME, ALICE, "Acme note", GLOBEX, BOB, "Globex note"],
    );
  });

  it("a member sees only their own group's notes", async () => {
    const aliceNotes = await asUser(ALICE, async (q) =>
      (await q("select group_id, body from notes order by body")).rows,
    );
    expect(aliceNotes).toHaveLength(1);
    expect(aliceNotes[0]).toMatchObject({ group_id: ACME, body: "Acme note" });

    const bobNotes = await asUser(BOB, async (q) =>
      (await q("select group_id, body from notes order by body")).rows,
    );
    expect(bobNotes).toHaveLength(1);
    expect(bobNotes[0]).toMatchObject({ group_id: GLOBEX, body: "Globex note" });
  });

  it("a user cannot insert a note into a group they don't belong to", async () => {
    await expect(
      asUser(BOB, async (q) => {
        await q("insert into notes (group_id, author_id, body) values ($1, $2, $3)", [
          ACME,
          BOB,
          "sneaky note",
        ]);
      }),
    ).rejects.toThrow(/row-level security/i);

    await asUser(ALICE, async (q) => {
      const { rows } = await q(
        "insert into notes (group_id, author_id, body) values ($1, $2, $3) returning group_id",
        [ACME, ALICE, "allowed note"],
      );
      expect(rows[0]).toMatchObject({ group_id: ACME });
    });
  });

  afterAll(async () => {
    await asOwner("delete from notes");
    await pool.end();
  });
});
