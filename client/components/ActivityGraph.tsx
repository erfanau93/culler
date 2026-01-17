import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText } from "react-native-svg";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface DailyData {
  date: string;
  calls: number;
  meetings: number;
  won: number;
}

interface ActivityGraphProps {
  data: DailyData[];
}

export function ActivityGraph({ data }: ActivityGraphProps) {
  const { theme } = useTheme();
  const screenWidth = Dimensions.get("window").width - Spacing.lg * 2;
  const graphWidth = screenWidth - Spacing.lg * 2;
  const graphHeight = 120;
  const padding = { left: 30, right: 10, top: 10, bottom: 25 };

  if (data.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.surface }]}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          No activity data yet
        </ThemedText>
      </View>
    );
  }

  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.calls, d.meetings * 5, d.won * 5)),
    5
  );

  const getX = (index: number): number => {
    const usableWidth = graphWidth - padding.left - padding.right;
    return padding.left + (index / (data.length - 1 || 1)) * usableWidth;
  };

  const getY = (value: number): number => {
    const usableHeight = graphHeight - padding.top - padding.bottom;
    return padding.top + usableHeight - (value / maxValue) * usableHeight;
  };

  const createPath = (key: "calls" | "meetings" | "won"): string => {
    if (data.length < 2) return "";
    const points = data.map((d, i) => ({
      x: getX(i),
      y: getY(key === "calls" ? d.calls : key === "meetings" ? d.meetings : d.won),
    }));

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cp1x = prev.x + (curr.x - prev.x) / 3;
      const cp2x = prev.x + (2 * (curr.x - prev.x)) / 3;
      path += ` C ${cp1x} ${prev.y}, ${cp2x} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return path;
  };

  const formatDateLabel = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString([], { weekday: "short" }).charAt(0);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <View style={styles.header}>
        <ThemedText type="body" style={{ fontWeight: "600" }}>Daily Activity</ThemedText>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.primary }]} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Calls
            </ThemedText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#FF6B6B" }]} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Meetings
            </ThemedText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#4CAF50" }]} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Won
            </ThemedText>
          </View>
        </View>
      </View>

      <Svg width={graphWidth} height={graphHeight}>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <Line
            key={ratio}
            x1={padding.left}
            y1={padding.top + (graphHeight - padding.top - padding.bottom) * ratio}
            x2={graphWidth - padding.right}
            y2={padding.top + (graphHeight - padding.top - padding.bottom) * ratio}
            stroke={theme.border}
            strokeWidth={0.5}
            strokeDasharray="2,2"
          />
        ))}

        {data.length >= 2 ? (
          <>
            <Path
              d={createPath("calls")}
              stroke={theme.primary}
              strokeWidth={2}
              fill="none"
            />
            <Path
              d={createPath("meetings")}
              stroke="#FF6B6B"
              strokeWidth={2}
              fill="none"
            />
            <Path
              d={createPath("won")}
              stroke="#4CAF50"
              strokeWidth={2}
              fill="none"
            />
          </>
        ) : null}

        {data.map((d, i) => (
          <React.Fragment key={i}>
            <Circle
              cx={getX(i)}
              cy={getY(d.calls)}
              r={3}
              fill={theme.primary}
            />
            {data.length <= 7 ? (
              <SvgText
                x={getX(i)}
                y={graphHeight - 5}
                fontSize={10}
                fill={theme.textSecondary}
                textAnchor="middle"
              >
                {formatDateLabel(d.date)}
              </SvgText>
            ) : null}
          </React.Fragment>
        ))}

        <SvgText
          x={padding.left - 5}
          y={padding.top + 4}
          fontSize={9}
          fill={theme.textSecondary}
          textAnchor="end"
        >
          {maxValue}
        </SvgText>
        <SvgText
          x={padding.left - 5}
          y={graphHeight - padding.bottom}
          fontSize={9}
          fill={theme.textSecondary}
          textAnchor="end"
        >
          0
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  legend: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
