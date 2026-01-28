export default {
  async fetch(_, env) {
    const { results } = await env.LABUREN_D1.prepare(
      "SELECT COUNT(*) as total FROM products",
    ).all();

    return new Response(
      JSON.stringify({
        ok: true,
        products: results[0].total,
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  },
};
