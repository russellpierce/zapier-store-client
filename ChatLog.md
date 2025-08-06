Also review the General Notes section to understand your expected behavior.
Add a todo item under ZSC to add to our CI/CD the stuff we need to make those deployments to CDNs happen.
LOG: The use of "LOG:" as a message prefix is an explicit reminder to log to ChatLog.md. This helps ensure important messages are captured consistently. We should allow all provided UUIDs that have the right character and hyphen pattern - not validate for a particular variant.
bump version as a bug fix and add a CHANGELOG.md entry
We want to drop the more involved UUID validations, just validate that we're allowing all hex digits in all positions and that the dashes are in the right position.
Include a specific testcase for this one as well.
LOG: In our integration test we need to validate that the actual Zapier Storage API will accept technically invalid UUIDs like the ones we just explicitly allowed for.
LOG: Add a task for simple retry logic in case there was a temporary web hiccup on an operation. Retry logic should default to True, but it should be something that can be disabled on object initialization.
