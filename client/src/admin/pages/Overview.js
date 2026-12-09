import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "@mui/x-charts/LineChart";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import PeopleAltOutlined from "@mui/icons-material/PeopleAltOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import { api, errMsg, imgUrl, money, fmtDate, STATUSES, statusLabel } from "../api";
import { Page, PageHeader, Loading, Empty, StatusBadge, ErrorBar, Num } from "../ui";

const BAR_COLORS = {
  pending: "var(--a-warning)",
  processing: "var(--a-info)",
  shipped: "var(--a-primary)",
  completed: "var(--a-success)",
  cancelled: "var(--a-danger)",
};

// Fill the last 30 days so the chart has a continuous axis, even on quiet days
function last30(series) {
  const byDay = Object.fromEntries(series.map((r) => [r.date, r]));
  const out = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0); // server buckets days in UTC
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const r = byDay[key] || {};
    out.push({ date: d, orders: Number(r.orders || 0), revenue: Number(r.revenue || 0) });
  }
  return out;
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [sum, ts, st, top, recent] = await Promise.all([
        api.get("/api/admin/stats/summary"),
        api.get("/api/admin/stats/sales-timeseries?range=30d"),
        api.get("/api/admin/stats/orders-by-status"),
        api.get("/api/admin/stats/top-products?limit=5"),
        api.get("/api/admin/stats/recent-orders?limit=6"),
      ]);
      setData({
        summary: sum.data || {},
        series: Array.isArray(ts.data) ? ts.data : [],
        status: st.data || {},
        top: Array.isArray(top.data) ? top.data : [],
        recent: Array.isArray(recent.data) ? recent.data : [],
      });
    } catch (e) {
      setError(errMsg(e, "Couldn't load the overview."));
      setData((d) => d || { summary: {}, series: [], status: {}, top: [], recent: [] });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const days = useMemo(() => last30(data?.series || []), [data]);
  const monthRevenue = days.reduce((a, d) => a + d.revenue, 0);
  const monthOrders = days.reduce((a, d) => a + d.orders, 0);
  const statusTotal = STATUSES.reduce((a, s) => a + Number(data?.status?.[s] || 0), 0);

  if (!data) return <Loading />;
  const s = data.summary;

  return (
    <Page>
      <PageHeader title="Overview" sub="How the store is doing right now.">
        <button className="a-btn" onClick={load}>
          <RefreshRounded /> Refresh
        </button>
      </PageHeader>

      <ErrorBar message={error} onRetry={load} />

      <section className="a-card a-kpis" aria-label="Key numbers">
        <div className="a-kpi">
          <div className="a-kpi-label">
            <PaymentsOutlined /> Revenue
          </div>
          <div className="a-kpi-value">
            <Num value={s.revenueTotal || 0} format={money} />
          </div>
          <div className="a-kpi-foot">
            <span className="up">{money(s.revenue7d)}</span> in the last 7 days
          </div>
        </div>
        <div className="a-kpi">
          <div className="a-kpi-label">
            <ReceiptLongOutlined /> Orders
          </div>
          <div className="a-kpi-value">
            <Num value={s.ordersTotal || 0} />
          </div>
          <div className="a-kpi-foot">{monthOrders} in the last 30 days</div>
        </div>
        <div className="a-kpi">
          <div className="a-kpi-label">
            <PeopleAltOutlined /> Customers
          </div>
          <div className="a-kpi-value">
            <Num value={s.usersTotal || 0} />
          </div>
          <div className="a-kpi-foot">
            <span className="up">+{s.usersNew7d || 0}</span> joined this week
          </div>
        </div>
        <div className="a-kpi">
          <div className="a-kpi-label">
            <Inventory2Outlined /> Products
          </div>
          <div className="a-kpi-value">
            <Num value={s.productsTotal || 0} />
          </div>
          <div className="a-kpi-foot">
            {s.outOfStock ? <span className="warn">{s.outOfStock} out of stock</span> : "All in stock"}
          </div>
        </div>
      </section>

      <div className="a-grid a-grid-2-1" style={{ marginBottom: 18 }}>
        <section className="a-card">
          <div className="a-card-head">
            <div>
              <div className="a-card-title">Revenue, last 30 days</div>
              <div className="a-card-note">
                {money(monthRevenue)} from {monthOrders} {monthOrders === 1 ? "order" : "orders"}
              </div>
            </div>
          </div>
          <div style={{ padding: "4px 8px 8px" }}>
            <LineChart
              height={270}
              margin={{ left: 8, right: 16, top: 16, bottom: 8 }}
              grid={{ horizontal: true }}
              hideLegend
              xAxis={[
                {
                  data: days.map((d) => d.date),
                  scaleType: "time",
                  valueFormatter: (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
                  tickNumber: 6,
                },
              ]}
              yAxis={[{ width: 56, valueFormatter: (v) => `$${Number(v).toLocaleString()}` }]}
              series={[
                {
                  data: days.map((d) => d.revenue),
                  label: "Revenue",
                  area: true,
                  showMark: false,
                  curve: "monotoneX",
                  color: "#C65D3A",
                  valueFormatter: (v) => money(v),
                },
              ]}
              sx={{
                "& .MuiAreaElement-root": { fillOpacity: 0.12 },
                "& .MuiLineElement-root": { strokeWidth: 2.5 },
                "& .MuiChartsGrid-line": { stroke: "var(--a-line)" },
                "& .MuiChartsAxis-line, & .MuiChartsAxis-tick": { stroke: "var(--a-line-2)" },
                "& .MuiChartsAxis-tickLabel": { fill: "var(--a-muted)" },
              }}
            />
          </div>
        </section>

        <section className="a-card">
          <div className="a-card-head">
            <div>
              <div className="a-card-title">Orders by status</div>
              <div className="a-card-note">{statusTotal} orders in total</div>
            </div>
          </div>
          <div className="a-card-body">
            {statusTotal === 0 ? (
              <Empty title="No orders yet">Orders show up here once customers check out.</Empty>
            ) : (
              <div className="a-bars">
                {STATUSES.map((st) => {
                  const n = Number(data.status[st] || 0);
                  return (
                    <div key={st} className="a-bar-row">
                      <span>{statusLabel(st)}</span>
                      <div className="a-bar">
                        <i style={{ width: `${(n / statusTotal) * 100}%`, background: BAR_COLORS[st] }} />
                      </div>
                      <span className="n">{n}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="a-grid a-grid-1-1">
        <section className="a-card">
          <div className="a-card-head">
            <div className="a-card-title">Best sellers</div>
            <Link to="/dashboard/products" className="a-btn a-btn-sm">
              All products
            </Link>
          </div>
          <div className="a-card-body">
            {data.top.length === 0 ? (
              <Empty title="Nothing sold yet">Your best sellers will be ranked here.</Empty>
            ) : (
              <ol className="a-rank">
                {data.top.map((p, i) => (
                  <li key={p.productId || i}>
                    <span className="pos">{i + 1}</span>
                    <img className="a-thumb" src={imgUrl(p.prodImage)} alt="" loading="lazy" />
                    <div style={{ minWidth: 0 }}>
                      <b title={p.prodName}>{p.prodName || "Removed product"}</b>
                      <small>
                        {Number(p.totalQty || 0)} sold · {Number(p.prodStock ?? 0)} in stock
                      </small>
                    </div>
                    <span className="rev">{money(p.revenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <section className="a-card">
          <div className="a-card-head">
            <div className="a-card-title">Latest orders</div>
            <Link to="/dashboard/orders" className="a-btn a-btn-sm">
              All orders
            </Link>
          </div>
          <div className="a-card-body" style={{ padding: "12px 0 4px" }}>
            {data.recent.length === 0 ? (
              <Empty title="No orders yet" />
            ) : (
              <div className="a-table-wrap">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th className="a-hide-sm">Date</th>
                      <th>Status</th>
                      <th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((o) => (
                      <tr key={o._id}>
                        <td>{o.user?.fullName || o.user?.name || o.user?.email || "Guest"}</td>
                        <td className="a-hide-sm">{fmtDate(o.createdAt)}</td>
                        <td>
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="num">{money(o.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </Page>
  );
}
