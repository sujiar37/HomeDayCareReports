import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { SafeAreaView } from "react-native-safe-area-context";
import Checkbox from "expo-checkbox";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Share } from "react-native";

/**
 * Static children list (can be fetched later)
 */
const childrenData = [
  { id: 1, name: "Ava" },
  { id: 2, name: "Leo" },
  { id: 3, name: "Mia" },
];

const activityOptions = ["Playtime", "Reading", "Outdoor", "Arts & Crafts"];

type DiaperStatus = "wet" | "dry" | "poop" | "";

interface DiaperEvent {
  time: string; // HH:mm
  type: "wet" | "dry" | "poop";
}

interface TimelineEvent {
  time: string;
  label: string;
}

interface ChildReport {
  id: number;
  diapers: DiaperEvent[];          // persisted history
  diaper: DiaperStatus;            // temporary UI selection
  meals: {
    morningSnack: boolean;
    lunch: boolean;
    eveningSnack: boolean;
  };
  napStart: string;
  napEnd: string;
  activities: string[];
  notes: string;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F2F4F7",
  },
  container: {
    padding: 16,
    paddingBottom: 120,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#111",
  },
  label: {
    fontSize: 14,
    color: "#555",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    backgroundColor: "#FFF",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  pill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 8,
    marginTop: 6,
  },
  pillActive: {
    backgroundColor: "#2563EB",
  },
  pillInactive: {
    backgroundColor: "#E5E7EB",
  },
  pillTextActive: {
    color: "#FFF",
    fontWeight: "600",
  },
  pillTextInactive: {
    color: "#111",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    marginTop: 6,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderColor: "#EEE",
  },
});

const DailyReportPage: React.FC = () => {
  const [children] = useState(childrenData);
  const [selectedChild, setSelectedChild] = useState<number | null>(null);
  const [reportDate, setReportDate] = useState<Date>(new Date());

  const [report, setReport] = useState<ChildReport>({
    id: 0,
    diapers: [],
    diaper: "",
    meals: {
      morningSnack: false,
      lunch: false,
      eveningSnack: false,
    },
    napStart: "",
    napEnd: "",
    activities: [],
    notes: "",
  });

  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);

  /**
   * Load report when child or date changes
   */
  useEffect(() => {
    if (!selectedChild) return;

    const dateString = `${reportDate.getFullYear()}-${String(reportDate.getMonth() + 1).padStart(2, "0")}-${String(reportDate.getDate()).padStart(2, "0")}`;

    console.log(`[FRONTEND] Fetching report for child=${selectedChild}, date=${dateString}`);

    fetch(`http://<apis_ip_address>:3000/reports/${selectedChild}?date=${dateString}`)
      .then((res) => {
        console.log("[FRONTEND] GET response status:", res.status);
        return res.json();
      })
      .then((data) => {
        console.log("[FRONTEND] GET response body:", data);

        setReport({
          id: selectedChild,
          diapers: data.diapers || [],
          diaper: "", // reset temporary selection
          meals: data.meals || { morningSnack: false, lunch: false, eveningSnack: false },
          napStart: data.napStart || "",
          napEnd: data.napEnd || "",
          activities: data.activities || [],
          notes: data.notes || "",
        });
      })
      .catch((err) => {
        console.error("[FRONTEND] GET error:", err);
      });

    fetch(`http://<apis_ip_address>:3000/reports/${selectedChild}/timeline?date=${dateString}`)
      .then((res) => res.json())
      .then((data) => {
        console.log("[FRONTEND] Timeline data:", data);
        setTimeline(data || []);
      })
      .catch((err) => {
        console.error("[FRONTEND] Timeline GET error:", err);
        setTimeline([]);
      });
  }, [selectedChild, reportDate]);

const buildSmsReport = (
  report: ChildReport,
  timeline: TimelineEvent[],
  childName: string,
  date: Date
) => {
  const dateStr = `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const meals = [];
  if (report.meals.morningSnack) meals.push("• Morning Snack");
  if (report.meals.lunch) meals.push("• Lunch");
  if (report.meals.eveningSnack) meals.push("• Evening Snack");

  return `
Daily Report – ${childName}
Date: ${dateStr}

Diaper History:
${report.diapers.length ? report.diapers.map(d => `${d.time} — ${d.type}`).join("\n") : "None"}

Nap:
${report.napStart && report.napEnd ? `${report.napStart} – ${report.napEnd}` : "Not recorded"}

Meals:
${meals.length ? meals.join("\n") : "None"}

Activities:
${report.activities.length ? report.activities.map(a => `• ${a}`).join("\n") : "None"}

Notes:
${report.notes || "—"}

—
Sent via Daycare Daily Report App
`.trim();
};

  /**
   * Handlers
   */
  const handleMealChange = (meal: keyof ChildReport["meals"]) => {
    setReport((prev) => ({
      ...prev,
      meals: { ...prev.meals, [meal]: !prev.meals[meal] },
    }));
  };

  const handleActivityChange = (activity: string) => {
    setReport((prev) => ({
      ...prev,
      activities: prev.activities.includes(activity)
        ? prev.activities.filter((a) => a !== activity)
        : [...prev.activities, activity],
    }));
  };

  const handleDiaperChange = (status: DiaperStatus) => {
    setReport((prev) => ({ ...prev, diaper: status }));
  };

  const handleNapChange = (field: "napStart" | "napEnd", value: string) => {
    setReport((prev) => ({ ...prev, [field]: value }));
  };

  const handleNotesChange = (value: string) => {
    setReport((prev) => ({ ...prev, notes: value }));
  };

  /**
   * Submit (partial update)
   */
  const handleSubmit = async () => {
    if (!selectedChild) {
      alert("Please select a child first");
      return;
    }

    const payload = {
      date: `${reportDate.getFullYear()}-${String(reportDate.getMonth() + 1).padStart(2,"0")}-${String(reportDate.getDate()).padStart(2,"0")}`,
      diaper: report.diaper || null,

      morningSnack: report.meals.morningSnack,
      lunch: report.meals.lunch,
      eveningSnack: report.meals.eveningSnack,

      napStart: report.napStart || null,
      napEnd: report.napEnd || null,
      activities: report.activities,
      notes: report.notes,
    };

    console.log("[FRONTEND] POST payload:", payload);

    try {
      const response = await fetch(
        `http://<apis_ip_address>:3000/reports/${selectedChild}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      console.log("[FRONTEND] POST status:", response.status);

      if (!response.ok) {
        const text = await response.text();
        console.error("[FRONTEND] POST failed:", text);
        alert("Error submitting report");
        return;
      }

      alert("Report submitted successfully");

      // Reset temporary diaper selection only
      setReport((prev) => ({ ...prev, diaper: "" }));

      // Fetch the merged report again to get correct diapers & meals
      const dateString = `${reportDate.getFullYear()}-${String(reportDate.getMonth() + 1).padStart(2, "0")}-${String(reportDate.getDate()).padStart(2, "0")}`;
      fetch(`http://<apis_ip_address>:3000/reports/${selectedChild}?date=${dateString}`)
        .then((res) => res.json())
        .then((data) => {
          console.log("[FRONTEND] Refresh GET:", data);
          setReport((prev) => ({
            ...prev,
            diapers: data.diapers || [],
            meals: data.meals || prev.meals,
            napStart: data.napStart || prev.napStart,
            napEnd: data.napEnd || prev.napEnd,
            activities: data.activities || prev.activities,
            notes: data.notes || prev.notes,
          }));
        });
    } catch (err) {
      console.error("[FRONTEND] POST error:", err);
      alert("Error submitting report");
    }
  };

  const handleShareReport = async () => {
    if (!selectedChild) return;

    const child = children.find(c => c.id === selectedChild);
    if (!child) return;

    const message = buildSmsReport(report, timeline, child.name, reportDate);

    try {
      await Share.share({
        message,
      });
    } catch (error) {
      console.error("[SHARE] Error sharing report:", error);
      alert("Unable to share report");
    }
  };

  /**
   * UI
   */
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Daily Report</Text>

          {/* Child & Date */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Child & Date</Text>

            <Text style={styles.label}>Child</Text>
            <Picker
              selectedValue={selectedChild ?? ""}
              onValueChange={(itemValue) => setSelectedChild(Number(itemValue))}
              itemStyle={{ color: "#2563EB", fontWeight: '700' }}
            >
              <Picker.Item label=" Select " value={null} />
              {children.map((c) => (
                <Picker.Item key={c.id} label={c.name} value={c.id} />
              ))}
            </Picker>

            <Text style={[styles.label, { marginTop: 10 }]}>Date</Text>
            <DateTimePicker
              value={reportDate}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                if (selectedDate) {
                  setReportDate(selectedDate);
                }
              }}
              style={{ width: "100%" }}
            />
          </View>

          {/* Timeline (read-only) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Timeline</Text>
            {timeline.length === 0 ? (
              <Text style={{ fontStyle: "italic" }}>No events yet</Text>
            ) : (
              <View style={{ marginTop: 5 }}>
                {timeline.map((event, index) => (
                  <Text key={index}>
                    <Text style={{ fontWeight: "bold" }}>{event.time}</Text> — {event.label}
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* Diaper history */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Diaper History:</Text>
            <View style={{ marginTop: 5 }}>
              {report.diapers.map((d, i) => (
                <Text key={i}>{d.time} — {d.type}</Text>
              ))}
            </View>
          </View>

          {/* Diaper */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Diaper</Text>
            <View style={styles.row}>
              {(["wet", "dry", "poop"] as DiaperStatus[]).map((status) => {
                const active = report.diaper === status;
                return (
                  <Pressable
                    key={status}
                    onPress={() =>
                      setReport((p) => ({
                        ...p,
                        diaper: p.diaper === status ? "" : status,
                      }))
                    }
                    style={[
                      styles.pill,
                      active ? styles.pillActive : styles.pillInactive,
                    ]}
                  >
                    <Text
                      style={active ? styles.pillTextActive : styles.pillTextInactive}
                    >
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Meals */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Meals</Text>
            <View style={styles.row}>
              {(["morningSnack", "lunch", "eveningSnack"] as const).map((meal) => (
                <View key={meal} style={styles.checkboxRow}>
                  <Checkbox
                    value={report.meals[meal]}
                    onValueChange={() => handleMealChange(meal)}
                  />
                  <Text style={{ marginLeft: 6 }}>
                    {meal === "morningSnack"
                      ? "Morning Snack"
                      : meal === "lunch"
                      ? "Lunch"
                      : "Evening Snack"}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Nap</Text>

            <View style={[styles.row, { justifyContent: "space-between" }]}>
              <View style={{ width: "48%" }}>
                <Text style={styles.label}>Start</Text>
                <DateTimePicker
                  mode="time"
                  display="compact"
                  value={
                    report.napStart
                      ? new Date(`1970-01-01T${report.napStart}:00`)
                      : new Date()
                  }
                  onChange={(event, selectedDate) => {
                    if (!selectedDate) return;

                    const hours = String(selectedDate.getHours()).padStart(2, "0");
                    const minutes = String(selectedDate.getMinutes()).padStart(2, "0");

                    handleNapChange("napStart", `${hours}:${minutes}`);
                  }}
                  style={{ width: "100%" }}
                />
              </View>

              <View style={{ width: "48%" }}>
                <Text style={styles.label}>End</Text>
                <DateTimePicker
                  mode="time"
                  display="compact"
                  value={
                    report.napEnd
                      ? new Date(`1970-01-01T${report.napEnd}:00`)
                      : new Date()
                  }
                  onChange={(event, selectedDate) => {
                    if (!selectedDate) return;

                    const hours = String(selectedDate.getHours()).padStart(2, "0");
                    const minutes = String(selectedDate.getMinutes()).padStart(2, "0");

                    handleNapChange("napEnd", `${hours}:${minutes}`);
                  }}
                  style={{ width: "100%" }}
                />
              </View>
            </View>
          </View>

          {/* Activities */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Activities</Text>
            <View style={styles.row}>
              {activityOptions.map((a) => (
                <View key={a} style={styles.checkboxRow}>
                  <Checkbox
                    value={report.activities.includes(a)}
                    onValueChange={() => handleActivityChange(a)}
                  />
                  <Text style={{ marginLeft: 6 }}>{a}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Notes */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <TextInput
              multiline
              numberOfLines={4}
              style={[styles.input, { height: 100, textAlignVertical: "top" }]}
              value={report.notes}
              onChangeText={handleNotesChange}
            />
          </View>
        </ScrollView>

        {/* Sticky Submit */}
        <View style={styles.footer}>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!selectedChild}
            style={{
              backgroundColor: selectedChild ? "#2563EB" : "#A5B4FC",
              paddingVertical: 14,
              borderRadius: 10,
              borderWidth: selectedChild ? 2 : 0,
              borderColor: selectedChild ? "#1D4ED8" : "transparent",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000",
              shadowOpacity: 0.2,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            <Text style={{ color: "#FFF", fontWeight: "600", fontSize: 16 }}>
              Submit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleShareReport}
            disabled={!selectedChild}
            style={{
              backgroundColor: selectedChild ? "#F3F4F6" : "#E5E7EB", // lighter gray
              paddingVertical: 12,
              borderRadius: 1,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: "#D1D5DB", // subtle border for secondary feel
            }}
          >
            <Text style={{ color: "#111", fontWeight: "600" }}>
              Share Report
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default DailyReportPage;
