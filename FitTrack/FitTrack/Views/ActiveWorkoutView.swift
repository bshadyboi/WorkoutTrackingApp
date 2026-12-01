import SwiftUI
import SwiftData
import UIKit

struct ActiveWorkoutView: View {
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \WorkoutSession.startedAt, order: .reverse) private var sessions: [WorkoutSession]
    @Query private var settings: [AppSettings]
    @Bindable var manager: WorkoutSessionManager

    @State private var exerciseIndex = 0
    @State private var showDiscardAlert = false
    @State private var showRestSheet = false
    @State private var showSwapPicker = false
    @State private var isFormCueExpanded = false
    @FocusState private var focusedField: ActiveWorkoutField?

    private var exercises: [ActiveExercise] { manager.exercises }

    private var safeExerciseIndex: Int {
        guard !exercises.isEmpty else { return 0 }
        return min(max(exerciseIndex, 0), exercises.count - 1)
    }

    private var currentExercise: ActiveExercise? {
        guard exercises.indices.contains(safeExerciseIndex) else { return nil }
        return exercises[safeExerciseIndex]
    }

    private var currentSetIndex: Int? {
        guard let exercise = currentExercise else { return nil }
        return exercise.sets.firstIndex(where: { !$0.isCompleted })
    }

    private var completedSessionSets: Int {
        exercises.reduce(0) { $0 + $1.sets.filter(\.isCompleted).count }
    }

    private var totalSessionSets: Int {
        exercises.reduce(0) { $0 + $1.sets.count }
    }

    private var activeProgramLabel: String {
        settings.first?.programSubtitle ?? "5-Day Shoulder-Safe ULPPL"
    }

    private var otherExerciseNames: Set<String> {
        Set(exercises.enumerated().compactMap { index, exercise in
            index == safeExerciseIndex ? nil : exercise.name
        })
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            AppTheme.background.ignoresSafeArea()

            VStack(spacing: 0) {
                header
                    .padding(.horizontal, 16)
                    .padding(.top, 8)
                    .padding(.bottom, 12)

                if let pr = manager.currentPRBanner {
                    PRBannerView(alert: pr)
                        .padding(.horizontal, 16)
                        .padding(.bottom, 10)
                }
                if let nudge = manager.currentOverloadNudge {
                    OverloadBannerView(nudge: nudge)
                        .padding(.horizontal, 16)
                        .padding(.bottom, 10)
                }

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 18) {
                        if currentExercise != nil {
                            activeCard
                        } else {
                            emptyState
                        }

                        upNextSection
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, showRestSheet ? 220 : 32)
                }
                .disabled(manager.isPaused)
                .opacity(manager.isPaused ? 0.35 : 1)
            }

            if showRestSheet && manager.restTimer.isActive && !manager.isPaused {
                restDrawer
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }

            if manager.isPaused {
                pausedOverlay
            }

            CelebrationToastOverlay()
                .padding(.top, 52)

            ConfettiOverlay()
        }
        .preferredColorScheme(.dark)
        .interactiveDismissDisabled()
        .onAppear {
            UIApplication.shared.isIdleTimerDisabled = !manager.isPaused
            jumpToFirstIncomplete()
            manager.syncActiveSetToWatch()
        }
        .onDisappear {
            UIApplication.shared.isIdleTimerDisabled = false
        }
        .onChange(of: manager.isPaused) { _, paused in
            UIApplication.shared.isIdleTimerDisabled = !paused
            if paused { showRestSheet = false }
        }
        .onChange(of: manager.restTimer.isActive) { _, active in
            withAnimation(.spring(response: 0.35, dampingFraction: 0.86)) {
                showRestSheet = active && !manager.isPaused
            }
        }
        .onChange(of: safeExerciseIndex) { _, _ in
            isFormCueExpanded = false
            manager.syncActiveSetToWatch()
        }
        .onChange(of: PhoneWatchSync.shared.pendingWatchCompleteSet) { _, pending in
            guard pending else { return }
            PhoneWatchSync.shared.pendingWatchCompleteSet = false
            guard !manager.isPaused, let setIndex = currentSetIndex else { return }
            logSet(at: setIndex)
        }
        .sheet(isPresented: $showSwapPicker) {
            ExercisePickerView(existingNames: otherExerciseNames) { entry in
                manager.swapExercise(at: safeExerciseIndex, with: entry, pastSessions: Array(sessions))
                isFormCueExpanded = false
                showSwapPicker = false
            }
        }
        .alert("Exit workout?", isPresented: $showDiscardAlert) {
            Button("Keep Training", role: .cancel) {}
            Button("Discard", role: .destructive) {
                manager.discardWorkout()
            }
        } message: {
            Text("Your progress for this session will not be saved.")
        }
        .toolbar {
            ToolbarItemGroup(placement: .keyboard) {
                Spacer()
                Button("Done") { focusedField = nil }
                    .foregroundStyle(EAColor.blue)
            }
        }
    }

    private var pausedOverlay: some View {
        ZStack {
            AppTheme.background.opacity(0.72).ignoresSafeArea()
            VStack(spacing: 16) {
                Image(systemName: "pause.circle.fill")
                    .font(.system(size: 56))
                    .foregroundStyle(EAColor.blue)
                Text("Workout paused")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(AppTheme.textPrimary)
                Text("Timer is frozen. Tap resume when you’re back.")
                    .font(.system(size: 14))
                    .foregroundStyle(AppTheme.textSecondary)
                    .multilineTextAlignment(.center)
                Button {
                    manager.resumeWorkout()
                } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "play.fill")
                        Text("Resume")
                            .fontWeight(.bold)
                    }
                    .foregroundStyle(AppTheme.background)
                    .frame(maxWidth: 220)
                    .padding(.vertical, 14)
                    .background(EAColor.blue)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
                .padding(.top, 8)
            }
            .padding(28)
        }
    }

    // MARK: - Header

    private var header: some View {
        let progress = totalSessionSets > 0
            ? Double(completedSessionSets) / Double(totalSessionSets)
            : 0

        return VStack(spacing: 12) {
            HStack(spacing: 8) {
                Text(activeProgramLabel)
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(AppTheme.primary)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(AppTheme.primaryMuted)
                    .clipShape(Capsule())
                Spacer(minLength: 4)
                Text(manager.dayName)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(AppTheme.textSecondary)
                    .lineLimit(1)
            }

            HStack {
                Button { showDiscardAlert = true } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 36, height: 36)
                        .background(AppTheme.surface)
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)

                Spacer()

                Text("Exercise \(safeExerciseIndex + 1) / \(max(exercises.count, 1))")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(EAColor.blue)

                Spacer()

                Button {
                    manager.completeWorkout(context: modelContext)
                } label: {
                    Text("Finish")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(EAColor.blue)
                }
                .buttonStyle(.plain)
                .disabled(manager.isPaused)
            }

            HStack {
                exerciseDots
                Spacer()
                TimelineView(.periodic(from: .now, by: 1)) { _ in
                    HStack(spacing: 6) {
                        Image(systemName: manager.isPaused ? "pause.fill" : "stopwatch")
                            .foregroundStyle(manager.isPaused ? EAColor.yellow : EAColor.blue)
                        Text(manager.formattedElapsed)
                            .font(.system(size: 16, weight: .semibold, design: .monospaced))
                            .foregroundStyle(AppTheme.textPrimary)
                            .monospacedDigit()
                    }
                }

                Button {
                    if manager.isPaused {
                        manager.resumeWorkout()
                    } else {
                        manager.pauseWorkout()
                    }
                } label: {
                    Image(systemName: manager.isPaused ? "play.fill" : "pause.fill")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(AppTheme.textPrimary)
                        .frame(width: 34, height: 34)
                        .background(AppTheme.surface)
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
                .padding(.leading, 8)
            }

            HStack {
                Text("Session progress")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(AppTheme.textSecondary)
                Spacer()
                Text("\(completedSessionSets)/\(totalSessionSets) sets")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .foregroundStyle(AppTheme.textSecondary)
                    .monospacedDigit()
            }
            PremiumProgressBar(
                value: progress,
                height: 6,
                tint: progress >= 1 ? AppTheme.success : AppTheme.primary
            )
        }
        .padding(12)
        .background(AppTheme.card)
        .clipShape(RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous)
                .stroke(AppTheme.border, lineWidth: 1)
        )
    }

    private var exerciseDots: some View {
        HStack(spacing: 6) {
            ForEach(exercises.indices, id: \.self) { index in
                Circle()
                    .fill(index == safeExerciseIndex ? EAColor.blue : AppTheme.border)
                    .frame(width: index == safeExerciseIndex ? 9 : 6, height: index == safeExerciseIndex ? 9 : 6)
                    .onTapGesture {
                        withAnimation(.easeInOut(duration: 0.2)) { exerciseIndex = index }
                    }
            }
        }
    }

    // MARK: - Active exercise + set table

    private var activeCard: some View {
        let exercise = exercises[safeExerciseIndex]
        let allDone = !exercise.sets.contains(where: { !$0.isCompleted })
        let isUnilateral = exercise.name.localizedCaseInsensitiveContains("/ arm")

        return VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 10) {
                    Text(exercise.name)
                        .font(.system(size: 22, weight: .bold))
                        .foregroundStyle(AppTheme.textPrimary)
                        .lineLimit(2)
                    HStack(spacing: 8) {
                        Text(exercise.muscle)
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(AppTheme.textSecondary)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(AppTheme.border)
                            .clipShape(Capsule())
                        if isUnilateral {
                            Text("/ arm")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(AppTheme.primary)
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(AppTheme.primaryMuted)
                                .clipShape(Capsule())
                        }
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        Button {
                            withAnimation(.easeInOut(duration: 0.18)) {
                                isFormCueExpanded.toggle()
                            }
                        } label: {
                            HStack(spacing: 7) {
                                Image(systemName: "info.circle")
                                    .font(.system(size: 12, weight: .semibold))
                                Text("Form Cue")
                                    .font(.system(size: 12, weight: .semibold))
                                Spacer()
                                Image(systemName: isFormCueExpanded ? "chevron.up" : "chevron.down")
                                    .font(.system(size: 10, weight: .bold))
                            }
                            .foregroundStyle(AppTheme.textSecondary)
                            .padding(.horizontal, 11)
                            .padding(.vertical, 9)
                            .background(AppTheme.border)
                            .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)

                        if isFormCueExpanded {
                            Text(exercise.instructions.isEmpty ? "No form cue available." : exercise.instructions)
                                .font(.system(size: 13))
                                .foregroundStyle(AppTheme.textSecondary)
                                .fixedSize(horizontal: false, vertical: true)
                                .padding(12)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(AppTheme.surface)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        }
                    }
                }
                Spacer(minLength: 0)
                Menu {
                    Button {
                        showSwapPicker = true
                    } label: {
                        Label("Swap exercise", systemImage: "arrow.triangle.2.circlepath")
                    }
                    if let videoURL = URL(string: exercise.videoURL), !exercise.videoURL.isEmpty {
                        Link(destination: videoURL) {
                            Label("Watch demo", systemImage: "play.rectangle")
                        }
                    }
                    if !allDone {
                        Button {
                            manager.addSet(toExerciseIndex: safeExerciseIndex)
                        } label: {
                            Label("Add set", systemImage: "plus")
                        }
                    }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 40, height: 40)
                        .background(AppTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .stroke(AppTheme.border, lineWidth: 1)
                        )
                }
                .accessibilityLabel("Exercise options")
            }

            HStack(spacing: 6) {
                Text("SET")
                    .frame(width: 42, alignment: .leading)
                Text("PREVIOUS")
                    .frame(width: 72, alignment: .leading)
                Text("LBS")
                    .frame(maxWidth: .infinity)
                Text("REPS")
                    .frame(maxWidth: .infinity)
                Spacer().frame(width: 40)
            }
            .font(.system(size: 10, weight: .bold))
            .foregroundStyle(AppTheme.textSecondary)
            .padding(.horizontal, 8)

            VStack(spacing: 6) {
                ForEach(exercise.sets.indices, id: \.self) { setIndex in
                    setTableRow(
                        exercise: exercise,
                        setIndex: setIndex,
                        isActive: setIndex == currentSetIndex
                    )
                }
            }

            if allDone {
                VStack(spacing: 10) {
                    Text("All sets done")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(EAColor.green)
                    if safeExerciseIndex < exercises.count - 1 {
                        Button("Next exercise →") {
                            withAnimation { exerciseIndex = safeExerciseIndex + 1 }
                        }
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(EAColor.blue)
                    } else {
                        Button("Finish workout") {
                            manager.completeWorkout(context: modelContext)
                        }
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(EAColor.green)
                    }
                }
                .frame(maxWidth: .infinity)
                .padding(.top, 4)
            }
        }
        .padding(16)
        .background(EAColor.card)
        .clipShape(RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: AppTheme.cardRadius, style: .continuous)
                .stroke(AppTheme.border, lineWidth: 1)
        )
        .gesture(
            DragGesture(minimumDistance: 40)
                .onEnded { value in
                    if value.translation.width < -50, safeExerciseIndex < exercises.count - 1 {
                        withAnimation { exerciseIndex = safeExerciseIndex + 1 }
                    } else if value.translation.width > 50, safeExerciseIndex > 0 {
                        withAnimation { exerciseIndex = safeExerciseIndex - 1 }
                    }
                }
        )
    }

    private func setTableRow(exercise: ActiveExercise, setIndex: Int, isActive: Bool) -> some View {
        let set = exercise.sets[setIndex]
        let ei = safeExerciseIndex
        let canComplete = setIndex == currentSetIndex || set.isCompleted
        let workingSetNumber = set.setNumber - (exercise.hasCrownSet ? 1 : 0)
        let setLabel = set.isCrown ? "F1" : "W\(workingSetNumber)"

        return HStack(spacing: 6) {
            Menu {
                Section("Reps in reserve") {
                    Button("3 RIR") { manager.exercises[ei].sets[setIndex].rir = 3 }
                    Button("2 RIR") { manager.exercises[ei].sets[setIndex].rir = 2 }
                    Button("1 RIR") { manager.exercises[ei].sets[setIndex].rir = 1 }
                    Button("0 RIR") { manager.exercises[ei].sets[setIndex].rir = 0 }
                    Button("Clear RIR") { manager.exercises[ei].sets[setIndex].rir = nil }
                }
            } label: {
                VStack(spacing: 1) {
                    Text(setLabel)
                        .font(.system(size: 11, weight: .bold, design: .monospaced))
                    if let rir = set.rir {
                        Text("RIR \(rir)")
                            .font(.system(size: 8, weight: .semibold))
                    }
                }
                .foregroundStyle(set.isCrown ? AppTheme.primary : AppTheme.textSecondary)
                .frame(width: 42, height: 40)
                .background(set.isCrown ? AppTheme.primary.opacity(0.15) : AppTheme.surface)
                .clipShape(Capsule())
            }
            .buttonStyle(.plain)
            .accessibilityHint("Tap to set reps in reserve")

            Text(set.previousLabel ?? "—")
                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                .foregroundStyle(AppTheme.textSecondary)
                .monospacedDigit()
                .lineLimit(1)
                .frame(width: 72, alignment: .leading)

            SetValueField(
                value: Binding(
                    get: { manager.exercises[ei].sets[setIndex].weight },
                    set: { manager.exercises[ei].sets[setIndex].weight = max(0, $0) }
                ),
                minimum: 0,
                focused: $focusedField,
                equals: .weight(set.id)
            )
            .frame(maxWidth: .infinity)

            SetValueField(
                value: Binding(
                    get: { manager.exercises[ei].sets[setIndex].reps },
                    set: { manager.exercises[ei].sets[setIndex].reps = max(1, $0) }
                ),
                minimum: 1,
                focused: $focusedField,
                equals: .reps(set.id)
            )
            .frame(maxWidth: .infinity)

            Button {
                if set.isCompleted {
                    manager.exercises[ei].sets[setIndex].isCompleted = false
                    manager.handleSetToggle(exerciseIndex: ei, setIndex: setIndex, isCompleted: false)
                } else if canComplete {
                    logSet(at: setIndex)
                }
            } label: {
                Image(systemName: set.isCompleted ? "checkmark" : "circle")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(set.isCompleted ? AppTheme.onPrimary : AppTheme.textSecondary)
                    .frame(width: 40, height: 44)
                    .background(set.isCompleted ? AppTheme.success : AppTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .stroke(set.isCompleted ? AppTheme.success : AppTheme.border, lineWidth: 1)
                    )
            }
            .buttonStyle(.plain)
            .disabled(!canComplete && !set.isCompleted)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .background(
            set.isCompleted
                ? AppTheme.success.opacity(0.08)
                : (isActive ? AppTheme.primary.opacity(0.08) : Color.clear)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(
                    set.isCompleted ? AppTheme.success.opacity(0.24) : (isActive ? AppTheme.primary.opacity(0.3) : Color.clear),
                    lineWidth: 1
                )
        )
    }

    // MARK: - Up next

    private var upNextSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("UP NEXT")
                .font(.system(size: 11, weight: .bold))
                .tracking(1.2)
                .foregroundStyle(EAColor.blue)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 10) {
                    ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                        if index != safeExerciseIndex {
                            Button {
                                withAnimation { exerciseIndex = index }
                            } label: {
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack {
                                        Text("\(index + 1)")
                                            .font(.caption2.weight(.bold))
                                            .foregroundStyle(EAColor.blue)
                                        Spacer()
                                        ExerciseIconView(name: exercise.name, muscle: exercise.muscle, size: 28, compact: true)
                                    }
                                    Text(exercise.name)
                                        .font(.system(size: 12, weight: .semibold))
                                        .foregroundStyle(AppTheme.textPrimary)
                                        .lineLimit(2)
                                        .frame(width: 110, alignment: .leading)
                                    Text("\(exercise.sets.count) sets")
                                        .font(.caption2)
                                        .foregroundStyle(AppTheme.textSecondary)
                                }
                                .padding(12)
                                .background(EAColor.card)
                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
        }
    }

    private var emptyState: some View {
        Text("No exercises in this session.")
            .foregroundStyle(AppTheme.textSecondary)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 40)
    }

    // MARK: - Rest drawer

    private var restDrawer: some View {
        TimelineView(.periodic(from: .now, by: 0.2)) { context in
            let remaining = manager.restTimer.remainingSeconds(at: context.date)
            let progress = manager.restTimer.progress(at: context.date)

            VStack(spacing: 0) {
                Capsule()
                    .fill(AppTheme.border)
                    .frame(width: 40, height: 4)
                    .padding(.top, 10)
                    .padding(.bottom, 14)

                HStack(alignment: .center, spacing: 12) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("REST")
                            .font(.system(size: 11, weight: .bold))
                            .tracking(1.2)
                            .foregroundStyle(AppTheme.textSecondary)
                        Text(currentExercise?.name ?? manager.dayName)
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(AppTheme.textPrimary)
                            .lineLimit(1)
                        Text("\(manager.restTimer.totalSeconds / 60):\(String(format: "%02d", manager.restTimer.totalSeconds % 60)) MIN")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(EAColor.blue)
                    }

                    Spacer(minLength: 4)

                    ZStack {
                        Circle()
                            .stroke(AppTheme.border, lineWidth: 8)
                            .frame(width: 88, height: 88)
                        Circle()
                            .trim(from: 0, to: progress)
                            .stroke(EAColor.blue, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                            .frame(width: 88, height: 88)
                        VStack(spacing: 2) {
                            Text(manager.restTimer.formattedRemaining(at: context.date))
                                .font(.system(size: 22, weight: .bold, design: .monospaced))
                                .foregroundStyle(AppTheme.textPrimary)
                                .monospacedDigit()
                            Text("REMAINING")
                                .font(.system(size: 8, weight: .bold))
                                .foregroundStyle(AppTheme.textSecondary)
                        }
                    }

                    Spacer(minLength: 4)

                    VStack(spacing: 8) {
                        Button {
                            manager.restTimer.adjust(bySeconds: 30)
                        } label: {
                            Text("+30s")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(EAColor.blue)
                                .frame(width: 56, height: 32)
                                .background(AppTheme.surface)
                                .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                        }
                        .buttonStyle(.plain)

                        Button {
                            manager.restTimer.adjust(bySeconds: -15)
                        } label: {
                            Text("−15s")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(AppTheme.textSecondary)
                                .frame(width: 56, height: 32)
                                .background(AppTheme.surface)
                                .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                        }
                        .buttonStyle(.plain)

                        Button {
                            manager.restTimer.cancel()
                            showRestSheet = false
                            advanceAfterRest()
                        } label: {
                            Text("SKIP")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(AppTheme.textPrimary)
                                .frame(width: 56, height: 32)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                                        .stroke(AppTheme.textPrimary.opacity(0.25), lineWidth: 1)
                                )
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 28)
            }
            .frame(maxWidth: .infinity)
            .background(EAColor.card)
            .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
            .shadow(color: .black.opacity(0.45), radius: 20, y: -4)
            .onChange(of: remaining) { _, newValue in
                if newValue == 0 {
                    manager.restTimer.finishIfExpired()
                    withAnimation { showRestSheet = false }
                    advanceAfterRest()
                }
            }
        }
        .padding(.horizontal, 8)
    }

    // MARK: - Actions

    private func logSet(at setIndex: Int) {
        guard !manager.isPaused else { return }
        let ei = safeExerciseIndex
        guard manager.exercises[ei].sets.indices.contains(setIndex) else { return }
        guard !manager.exercises[ei].sets[setIndex].isCompleted else { return }

        let exerciseName = manager.exercises[ei].name
        let setNumber = manager.exercises[ei].sets[setIndex].displayLabel

        manager.exercises[ei].sets[setIndex].isCompleted = true
        let wasAuto = manager.autoStartRest
        manager.handleSetToggle(exerciseIndex: ei, setIndex: setIndex, isCompleted: true)

        let set = manager.exercises[ei].sets[setIndex]
        let rest = manager.restSeconds(
            forSetNumber: set.setNumber,
            plannedSetCount: manager.exercises[ei].plannedSetCount,
            hasCrownSet: manager.exercises[ei].hasCrownSet
        )
        if !wasAuto || !manager.restTimer.isActive {
            manager.restTimer.start(
                seconds: rest,
                exerciseName: exerciseName,
                workoutName: manager.dayName
            )
        }
        withAnimation(.spring(response: 0.35, dampingFraction: 0.86)) {
            showRestSheet = true
        }

        let completedInExercise = manager.exercises[ei].sets.filter(\.isCompleted).count
        let totalInExercise = manager.exercises[ei].sets.count
        let exerciseDone = !manager.exercises[ei].sets.contains(where: { !$0.isCompleted })

        if exerciseDone {
            let nextName = ei < manager.exercises.count - 1 ? manager.exercises[ei + 1].name : nil
            CelebrationCenter.shared.show(
                emoji: "✅",
                title: "\(exerciseName) done",
                subtitle: nextName.map { "Up next: \($0)" } ?? "Last exercise — finish when ready",
                tint: EAColor.green,
                duration: 2.0
            )
        } else {
            let restLabel = String(format: "%d:%02d", rest / 60, rest % 60)
            CelebrationCenter.shared.show(
                emoji: "💪",
                title: "Set \(setNumber) logged",
                subtitle: "\(completedInExercise)/\(totalInExercise) · rest \(restLabel)",
                tint: EAColor.blue
            )
        }

        let nextIncomplete = manager.exercises[ei].sets.firstIndex(where: { !$0.isCompleted })
        if let next = nextIncomplete {
            let justLogged = manager.exercises[ei].sets[setIndex]
            if manager.exercises[ei].sets[next].weight == 0 {
                manager.exercises[ei].sets[next].weight = justLogged.weight
            }
            if manager.exercises[ei].sets[next].reps <= 1 && justLogged.reps > 1 {
                manager.exercises[ei].sets[next].reps = justLogged.reps
            }
            if manager.exercises[ei].sets[next].rir == nil {
                manager.exercises[ei].sets[next].rir = justLogged.rir
            }
        }
    }

    private func advanceAfterRest() {
        let ei = safeExerciseIndex
        guard exercises.indices.contains(ei) else { return }
        if manager.exercises[ei].sets.contains(where: { !$0.isCompleted }) {
            return
        }
        if ei < exercises.count - 1 {
            withAnimation { exerciseIndex = ei + 1 }
        }
    }

    private func jumpToFirstIncomplete() {
        if let index = exercises.firstIndex(where: { $0.sets.contains(where: { !$0.isCompleted }) }) {
            exerciseIndex = index
        }
    }
}
