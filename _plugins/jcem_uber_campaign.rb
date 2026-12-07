# JeanCarloEM · MPL-2.0 · Apresentação da configuração comercial da campanha.
require "json"
require "open3"

module JcemUberCampaign
  def uber_brl(cents)
    whole, fraction = Integer(cents).divmod(100)
    format("R$ %d,%02d", whole, fraction)
  end

  def uber_pix_svg(pix)
    script = File.expand_path("../scripts/render-uber-pix.mjs", __dir__)
    svg, error, status = Open3.capture3("node", script, stdin_data: JSON.generate(pix))
    raise "Falha ao gerar QR Pix comercial: #{error}" unless status.success?
    svg
  end
end

Liquid::Template.register_filter(JcemUberCampaign)
