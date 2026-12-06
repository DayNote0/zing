const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# [zing] ReactCodegen race fix';

const FIX_RUBY = `
  ${MARKER}
  # Make Xcode wait for codegen .mm outputs before compiling ReactCodegen Sources.
  installer.pods_project.targets.each do |target|
    next unless target.name == 'ReactCodegen'
    phase = target.shell_script_build_phases.find { |p| p.name == '[CP-User] Generate Specs' }
    next unless phase
    phase.always_out_of_date = '1'
    generated = '$(PODS_ROOT)/../build/generated/ios/ReactCodegen'
    phase.output_paths = [
      '$(DERIVED_FILE_DIR)/react-codegen.log',
      "#{generated}/rngesturehandler_codegen/rngesturehandler_codegen-generated.mm",
      "#{generated}/rnreanimated/rnreanimated-generated.mm",
      "#{generated}/rnscreens/rnscreens-generated.mm",
      "#{generated}/rnworklets/rnworklets-generated.mm",
      "#{generated}/safeareacontext/safeareacontext-generated.mm",
    ]
  end
`;

function withReactCodegenRaceFix(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const podfilePath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfilePath, 'utf8');
      if (contents.includes(MARKER)) {
        return cfg;
      }
      if (!contents.includes('react_native_post_install(')) {
        return cfg;
      }
      // Insert fix after react_native_post_install(...) block ends (matching closing paren line).
      contents = contents.replace(
        /react_native_post_install\([\s\S]*?\n\s*\)\n/,
        (match) => `${match}${FIX_RUBY}`,
      );
      fs.writeFileSync(podfilePath, contents);
      return cfg;
    },
  ]);
}

module.exports = withReactCodegenRaceFix;
