import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { EnumConstantReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { SuperExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitEnumConstantReferenceExpression(
    expression: EnumConstantReferenceExpression,
  ): void {
    this.calls.push(["enum", expression]);
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    this.calls.push(["local", expression]);
  }

  public override visitObjectTypeReferenceExpression(
    expression: ObjectTypeReferenceExpression,
  ): void {
    this.calls.push(["objectType", expression]);
  }

  public override visitSuperExpression(expression: SuperExpression): void {
    this.calls.push(["super", expression]);
  }

  public override visitThisExpression(expression: ThisExpression): void {
    this.calls.push(["this", expression]);
  }

  public override visitTypeReferenceDotClassExpression(
    expression: TypeReferenceDotClassExpression,
  ): void {
    this.calls.push(["dotClass", expression]);
  }
}

test("terminal reference expressions preserve Java constructors, identity, text, and flags", () => {
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const local = new LocalVariableReferenceExpression(
    0x1_0000_0001,
    PrimitiveType.TYPE_INT,
    "value",
  );
  const localWithoutLine = new LocalVariableReferenceExpression(owner, "owner");
  const thisExpression = new ThisExpression(0xffff_ffff, owner);
  const thisWithoutLine = new ThisExpression(owner);
  const superExpression = new SuperExpression(2, owner);
  const superWithoutLine = new SuperExpression(owner);
  const enumExpression = new EnumConstantReferenceExpression(3, owner, "A");
  const enumWithoutLine = new EnumConstantReferenceExpression(owner, "B");
  const objectTypeExpression = new ObjectTypeReferenceExpression(
    0x1_0000_0002,
    owner,
    false,
  );
  const objectTypeWithoutLine = new ObjectTypeReferenceExpression(owner);
  const objectTypeWithoutLineImplicit = new ObjectTypeReferenceExpression(owner, false);
  const objectTypeWithLineImplicit = new ObjectTypeReferenceExpression(4, owner);
  const dotClassExpression = new TypeReferenceDotClassExpression(
    0xffff_ffff,
    PrimitiveType.TYPE_INT,
  );
  const dotClassWithoutLine = new TypeReferenceDotClassExpression(owner);

  assert.equal(local.getLineNumber(), 1);
  assert.equal(localWithoutLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(local.getType(), PrimitiveType.TYPE_INT);
  assert.equal(local.getName(), "value");
  assert.equal(local.isLocalVariableReferenceExpression(), true);
  assert.equal(local.getPriority(), 0);
  assert.equal(
    local.toString(),
    "LocalVariableReferenceExpression{type=PrimitiveType{primitive=int}, name=value}",
  );
  local.setType(owner);
  assert.equal(local.getType(), owner);

  assert.equal(thisExpression.getLineNumber(), -1);
  assert.equal(thisWithoutLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(thisExpression.getType(), owner);
  assert.equal(thisExpression.isExplicit(), true);
  assert.equal(thisExpression.isThisExpression(), true);
  assert.equal(thisExpression.getPriority(), 0);
  assert.equal(thisExpression.toString(), "ThisExpression{ObjectType{pkg/Owner}}");
  thisExpression.setExplicit(false);
  assert.equal(thisExpression.isExplicit(), false);

  assert.equal(superExpression.getLineNumber(), 2);
  assert.equal(superWithoutLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(superExpression.getType(), owner);
  assert.equal(superExpression.isSuperExpression(), true);
  assert.equal(superExpression.getPriority(), 0);
  assert.equal(superExpression.toString(), "SuperExpression{ObjectType{pkg/Owner}}");

  assert.equal(enumExpression.getLineNumber(), 3);
  assert.equal(enumWithoutLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(enumExpression.getType(), owner);
  assert.equal(enumExpression.getObjectType(), owner);
  assert.equal(enumExpression.getName(), "A");
  assert.equal(enumExpression.getPriority(), 0);
  assert.equal(
    enumExpression.toString(),
    "EnumConstantReferenceExpression{type=ObjectType{pkg/Owner}, name=A}",
  );

  assert.equal(objectTypeExpression.getLineNumber(), 2);
  assert.equal(objectTypeWithoutLine.getLineNumber(), 0);
  assert.equal(objectTypeWithoutLineImplicit.getLineNumber(), 0);
  assert.equal(objectTypeWithoutLineImplicit.isExplicit(), false);
  assert.equal(objectTypeWithLineImplicit.getLineNumber(), 4);
  assert.equal(objectTypeWithLineImplicit.isExplicit(), true);
  assert.equal(objectTypeExpression.getType(), owner);
  assert.equal(objectTypeExpression.getObjectType(), owner);
  assert.equal(objectTypeExpression.isExplicit(), false);
  assert.equal(objectTypeExpression.getPriority(), 0);
  assert.equal(objectTypeExpression.isObjectTypeReferenceExpression(), true);
  assert.equal(
    objectTypeExpression.toString(),
    "ObjectTypeReferenceExpression{ObjectType{pkg/Owner}}",
  );
  objectTypeExpression.setExplicit(true);
  assert.equal(objectTypeExpression.isExplicit(), true);

  assert.equal(dotClassExpression.getLineNumber(), -1);
  assert.equal(dotClassWithoutLine.getLineNumber(), 0);
  assert.equal(dotClassExpression.getTypeDotClass(), PrimitiveType.TYPE_INT);
  assert.equal(dotClassExpression.getPriority(), 0);
  assert.equal(
    dotClassExpression.toString(),
    "TypeReferenceDotClassExpression{PrimitiveType{primitive=int}}",
  );
  const classType = dotClassExpression.getType();
  assert.ok(classType instanceof ObjectType);
  assert.notEqual(classType, ObjectType.TYPE_CLASS);
  assert.equal(classType.getInternalName(), "java/lang/Class");
  assert.equal(classType.getTypeArguments(), PrimitiveType.TYPE_INT);
});

test("terminal reference expressions preserve Java runtime-null behavior", () => {
  const local = new LocalVariableReferenceExpression(
    null as unknown as Type,
    null as unknown as string,
  );
  const thisExpression = new ThisExpression(null as unknown as Type);
  const superExpression = new SuperExpression(null as unknown as Type);
  const enumExpression = new EnumConstantReferenceExpression(
    null as unknown as ObjectType,
    null as unknown as string,
  );
  const objectTypeExpression = new ObjectTypeReferenceExpression(
    null as unknown as ObjectType,
  );
  const dotClassExpression = new TypeReferenceDotClassExpression(
    null as unknown as Type,
  );

  assert.equal(local.getType(), null);
  assert.equal(local.getName(), null);
  assert.equal(
    local.toString(),
    "LocalVariableReferenceExpression{type=null, name=null}",
  );
  assert.equal(thisExpression.getType(), null);
  assert.equal(thisExpression.toString(), "ThisExpression{null}");
  assert.equal(superExpression.getType(), null);
  assert.equal(superExpression.toString(), "SuperExpression{null}");
  assert.equal(enumExpression.getType(), null);
  assert.equal(enumExpression.getObjectType(), null);
  assert.equal(enumExpression.getName(), null);
  assert.equal(
    enumExpression.toString(),
    "EnumConstantReferenceExpression{type=null, name=null}",
  );
  assert.equal(objectTypeExpression.getType(), null);
  assert.equal(objectTypeExpression.getObjectType(), null);
  assert.equal(
    objectTypeExpression.toString(),
    "ObjectTypeReferenceExpression{null}",
  );
  assert.equal(dotClassExpression.getTypeDotClass(), null);
  assert.equal(dotClassExpression.getType(), ObjectType.TYPE_CLASS);
  assert.equal(dotClassExpression.toString(), "TypeReferenceDotClassExpression{null}");
});

test("terminal reference expressions dispatch to their exact named visitor methods", () => {
  const owner = ObjectType.TYPE_OBJECT;
  const expressions = [
    new EnumConstantReferenceExpression(owner, "A"),
    new LocalVariableReferenceExpression(owner, "x"),
    new ObjectTypeReferenceExpression(owner),
    new SuperExpression(owner),
    new ThisExpression(owner),
    new TypeReferenceDotClassExpression(owner),
  ] as const;
  const visitor = new RecordingVisitor();

  for (const expression of expressions) {
    expression.accept(visitor);
  }

  assert.deepEqual(visitor.calls, [
    ["enum", expressions[0]],
    ["local", expressions[1]],
    ["objectType", expressions[2]],
    ["super", expressions[3]],
    ["this", expressions[4]],
    ["dotClass", expressions[5]],
  ]);
});
