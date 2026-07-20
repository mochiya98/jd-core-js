#!/bin/bash

TEMPLATE='I am currently developing a javascript port of jd-core.
The attached zip file contains the entire source code for this project.
As an excellent programmer, please complete the target task by following the steps below.

1. Extract the zip file so that the contents of the project can be inspected.
2. Read and write files as needed to accomplish the target task described later.
3. Once the work is complete, package the entire project source code into a zip file again. This applies when the work involves changes. For investigation tasks, report the findings directly to the user instead.

# Rules

(not defined yet)

## What to do

{TASK}'
PACKED_FILE="pack.zip"

rm -f "$PACKED_FILE"
COPYFILE_DISABLE=1 zip -r "$PACKED_FILE" . -x '.git/*' 'node_modules/*' 'ui/node_modules/*' '.yarn/cache/*' 'ui/.yarn/cache/*' '*.zip' 'pack.sh' 'dist/*' '*.7z' 'ui/public/jmods/*'
node ~/new_gpt_session.js "$TEMPLATE" "$(pwd)/$PACKED_FILE"
