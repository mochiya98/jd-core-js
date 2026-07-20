/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { MemberDeclaration } from "../../../../model/javasyntax/declaration/MemberDeclaration.ts";
import { MemberDeclarations } from "../../../../model/javasyntax/declaration/MemberDeclarations.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";
import type { ClassFileMemberDeclaration } from "../model/javasyntax/declaration/ClassFileMemberDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireMember(
  member: ClassFileMemberDeclaration | null | undefined,
): ClassFileMemberDeclaration {
  if (member === null || member === undefined) {
    throw javaError("NullPointerException");
  }

  return member;
}

type MemberList<T extends ClassFileMemberDeclaration> = DefaultList<T | null>;

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.MergeMembersUtil. */
export class MergeMembersUtil {
  protected static readonly MEMBER_DECLARATION_COMPARATOR = (
    left: ClassFileMemberDeclaration,
    right: ClassFileMemberDeclaration,
  ): number => {
    let leftLineNumber = left.getFirstLineNumber() | 0;
    let rightLineNumber = right.getFirstLineNumber() | 0;

    if (leftLineNumber === 0) {
      leftLineNumber = 0x7fff_ffff;
    }
    if (rightLineNumber === 0) {
      rightLineNumber = 0x7fff_ffff;
    }

    return (leftLineNumber - rightLineNumber) | 0;
  };

  public static merge<
    F extends ClassFileMemberDeclaration,
    M extends ClassFileMemberDeclaration,
    I extends ClassFileMemberDeclaration,
  >(
    fields: MemberList<F> | null,
    methods: MemberList<M> | null,
    innerTypes: MemberList<I> | null,
  ): MemberDeclarations {
    let size = fields === null ? 0 : fields.size();

    if (methods !== null) {
      size += methods.size();
    }
    if (innerTypes !== null) {
      size += innerTypes.size();
    }

    const result = new MemberDeclarations(size);

    MergeMembersUtil.mergeInto(result, fields);
    MergeMembersUtil.mergeInto(result, methods);
    MergeMembersUtil.mergeInto(result, innerTypes);

    return result;
  }

  protected static mergeInto<T extends ClassFileMemberDeclaration>(
    result: MemberDeclarations,
    members: MemberList<T> | null,
  ): void {
    if (members === null || members.isEmpty()) {
      return;
    }

    MergeMembersUtil.sort(members);

    if (result.isEmpty()) {
      result.addAll(MergeMembersUtil.range(members, 0, members.size()));
      return;
    }

    let resultIndex = 0;
    let resultLength = result.size();
    let listStartIndex = 0;
    let listEndIndex = 0;
    const listLength = members.size();
    let listLineNumber = 0;

    while (listEndIndex < listLength) {
      while (listEndIndex < listLength) {
        listLineNumber =
          requireMember(members.get(listEndIndex++)).getFirstLineNumber() | 0;
        if (listLineNumber > 0) {
          break;
        }
      }

      if (listLineNumber === 0) {
        result.addAll(
          MergeMembersUtil.range(members, listStartIndex, listEndIndex),
        );
      } else {
        while (resultIndex < resultLength) {
          const member = requireMember(
            result.get(resultIndex) as ClassFileMemberDeclaration | null,
          );
          const resultLineNumber = member.getFirstLineNumber() | 0;
          if (resultLineNumber > listLineNumber) {
            break;
          }
          resultIndex++;
        }

        result.addAll(
          resultIndex,
          MergeMembersUtil.range(members, listStartIndex, listEndIndex),
        );

        const subListLength = listEndIndex - listStartIndex;
        resultIndex += subListLength;
        resultLength += subListLength;
        listStartIndex = listEndIndex;
      }
    }
  }

  protected static sort<T extends ClassFileMemberDeclaration>(
    members: MemberList<T>,
  ): void {
    let order = 0;
    let lastLineNumber = 0;

    for (const nullableMember of members) {
      const lineNumber =
        requireMember(nullableMember).getFirstLineNumber() | 0;

      if (lineNumber > 0 && lineNumber !== lastLineNumber) {
        if (lastLineNumber > 0) {
          if (order === 0) {
            order = lineNumber > lastLineNumber ? 1 : 2;
          } else if (order === 1) {
            if (lineNumber < lastLineNumber) {
              order = 3;
              break;
            }
          } else if (order === 2 && lineNumber > lastLineNumber) {
            order = 3;
            break;
          }
        }

        lastLineNumber = lineNumber;
      }
    }

    switch (order) {
      case 2:
        MergeMembersUtil.reverse(members);
        break;
      case 3:
        MergeMembersUtil.stableSort(members);
        break;
    }
  }

  private static reverse<T extends ClassFileMemberDeclaration>(
    members: MemberList<T>,
  ): void {
    for (
      let leftIndex = 0, rightIndex = members.size() - 1;
      leftIndex < rightIndex;
      leftIndex++, rightIndex--
    ) {
      const left = members.get(leftIndex);
      members.set(leftIndex, members.get(rightIndex));
      members.set(rightIndex, left);
    }
  }

  private static stableSort<T extends ClassFileMemberDeclaration>(
    members: MemberList<T>,
  ): void {
    const sorted = members.toArray();
    sorted.sort((left, right) =>
      MergeMembersUtil.MEMBER_DECLARATION_COMPARATOR(
        requireMember(left),
        requireMember(right),
      ),
    );

    for (let index = 0; index < sorted.length; index++) {
      members.set(index, sorted[index] as T | null);
    }
  }

  private static range<T extends ClassFileMemberDeclaration>(
    members: MemberList<T>,
    fromIndex: number,
    toIndex: number,
  ): MemberDeclaration[] {
    const result: MemberDeclaration[] = [];

    for (let index = fromIndex; index < toIndex; index++) {
      result.push(requireMember(members.get(index)));
    }

    return result;
  }
}
