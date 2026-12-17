import { createSerializer, parseAsInteger } from "nuqs/server";

// The person the tree is centred on, kept in the URL (/tree?person=12) so
// that a view can be shared. Absent: the default person (most descendants).
// Read in the browser only (FamilyTree): the server sends the whole tree.

export const treeSearchParams = {
  person: parseAsInteger,
};

/** Link to the tree centred on someone: serializeTreeSearchParams("/tree", { person: 12 }). */
export const serializeTreeSearchParams = createSerializer(treeSearchParams);
