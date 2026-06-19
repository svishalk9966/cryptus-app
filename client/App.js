import React, { useContext } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

// Auth Screens
import WelcomeScreen  from './src/screens/auth/WelcomeScreen';
import LoginScreen    from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';

// Admin Screens
import AdminDashboard            from './src/screens/admin/AdminDashboard';
import AdminApprovalScreen       from './src/screens/admin/AdminApprovalScreen';
import AdminUserList             from './src/screens/admin/AdminUserList';
import AdminCourseList           from './src/screens/admin/AdminCourseList';
import AdminCourseRequests       from './src/screens/admin/AdminCourseRequests';
import AdminStudentTeacherMapping from './src/screens/admin/AdminStudentTeacherMapping';
import AdminReportsList          from './src/screens/admin/AdminReportsList';
import AdminSettingsScreen       from './src/screens/admin/AdminSettingsScreen';
import AdminUserDetailsScreen    from './src/screens/admin/AdminUserDetailsScreen';

// Teacher Screens
import TeacherDashboard                from './src/screens/teacher/TeacherDashboard';
import TeacherClassesScreen            from './src/screens/teacher/TeacherClassesScreen';
import TeacherAttendanceScreen         from './src/screens/teacher/TeacherAttendanceScreen';
import TeacherAttendanceHistoryScreen  from './src/screens/teacher/TeacherAttendanceHistoryScreen';
import TeacherClassConductedScreen     from './src/screens/teacher/TeacherClassConductedScreen';
import TeacherAttendanceRequestsScreen from './src/screens/teacher/TeacherAttendanceRequestsScreen';
import TeacherSubjectRequestScreen     from './src/screens/teacher/TeacherSubjectRequestScreen';
import TeacherSettingsScreen           from './src/screens/teacher/TeacherSettingsScreen';

// Student Screens
import StudentDashboard              from './src/screens/student/StudentDashboard';
import StudentCoursesScreen          from './src/screens/student/StudentCoursesScreen';
import StudentAttendanceRequestScreen from './src/screens/student/StudentAttendanceRequestScreen';
import StudentSettingsScreen         from './src/screens/student/StudentSettingsScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

// ── Auth Stack ────────────────────────────────────────────────────
const AuthStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Welcome"  component={WelcomeScreen} />
        <Stack.Screen name="Login"    component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
);

// ── Admin Stack ───────────────────────────────────────────────────
const AdminDashStack = () => (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#1A237E' }, headerTintColor: '#FFF', headerTitleStyle: { fontWeight: '800' } }}>
        <Stack.Screen name="AdminHome"                  component={AdminDashboard}             options={{ title: 'Dashboard' }} />
        <Stack.Screen name="AdminApprovalTab"           component={AdminApprovalScreen}        options={{ title: 'Approvals' }} />
        <Stack.Screen name="AdminUserList"              component={AdminUserList}              options={{ title: 'Manage Users' }} />
        <Stack.Screen name="AdminCourseList"            component={AdminCourseList}            options={{ title: 'Courses' }} />
        <Stack.Screen name="AdminCourseRequests"        component={AdminCourseRequests}        options={{ title: 'Course Requests' }} />
        <Stack.Screen name="AdminStudentTeacherMapping" component={AdminStudentTeacherMapping} options={{ title: 'Mappings' }} />
        <Stack.Screen name="AdminReportsList"           component={AdminReportsList}           options={{ title: 'Reports' }} />
        <Stack.Screen name="AdminUserDetails"           component={AdminUserDetailsScreen}     options={{ title: 'User Details' }} />
    </Stack.Navigator>
);

const AdminTabs = () => {
    const { theme: T } = useTheme();
    return (
        <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: T.tabBar, borderTopColor: T.tabBorder, height: 66, paddingBottom: 8 }, tabBarActiveTintColor: '#7C83FD', tabBarInactiveTintColor: T.textMuted, tabBarShowLabel: false }}>
            <Tab.Screen name="AdminDashTab"    component={AdminDashStack}     options={{ tabBarIcon: ({ color }) => <TabItem icon="home-outline"     label="Dashboard" color={color} /> }} />
            <Tab.Screen name="AdminApprovalTab" component={AdminApprovalScreen} options={{ tabBarIcon: ({ color }) => <TabItem icon="people-outline"   label="Approvals" color={color} /> }} />
            <Tab.Screen name="AdminSettingsTab" component={AdminSettingsScreen} options={{ tabBarIcon: ({ color }) => <TabItem icon="settings-outline" label="Settings"  color={color} /> }} />
        </Tab.Navigator>
    );
};

// ── Teacher Stack ─────────────────────────────────────────────────
const TeacherDashStack = () => (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#1565C0' }, headerTintColor: '#FFF', headerTitleStyle: { fontWeight: '800' } }}>
        <Stack.Screen name="TeacherHome"              component={TeacherDashboard}                options={{ headerShown: false }} />
        <Stack.Screen name="TeacherSubjectRequest"    component={TeacherSubjectRequestScreen}    options={{ title: 'Subject Requests' }} />
        <Stack.Screen name="TeacherClassConducted"    component={TeacherClassConductedScreen}    options={{ title: 'Total Class Attendance' }} />
        <Stack.Screen name="TeacherAttendanceHistory" component={TeacherAttendanceHistoryScreen} options={{ title: 'Attendance History' }} />
        <Stack.Screen name="TAttReqTab"               component={TeacherAttendanceRequestsScreen} options={{ title: 'Student Requests' }} />
        <Stack.Screen name="TeacherSettings"          component={TeacherSettingsScreen}          options={{ title: 'Settings' }} />
    </Stack.Navigator>
);

const TeacherClassStack = () => (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#1565C0' }, headerTintColor: '#FFF', headerTitleStyle: { fontWeight: '800' } }}>
        <Stack.Screen name="TeacherClasses"           component={TeacherClassesScreen}           options={{ title: 'My Classes' }} />
        <Stack.Screen name="TeacherAttendance"        component={TeacherAttendanceScreen}        options={{ title: 'Mark Attendance' }} />
        <Stack.Screen name="TeacherAttendanceHistory" component={TeacherAttendanceHistoryScreen} options={{ title: 'Attendance History' }} />
        <Stack.Screen name="TeacherClassConducted"    component={TeacherClassConductedScreen}    options={{ title: 'Total Class Attendance' }} />
    </Stack.Navigator>
);

const TeacherTabs = () => {
    const { theme: T } = useTheme();
    return (
        <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: T.tabBar, borderTopColor: T.tabBorder, height: 66, paddingBottom: 8 }, tabBarActiveTintColor: '#1565C0', tabBarInactiveTintColor: T.textMuted, tabBarShowLabel: false }}>
            <Tab.Screen name="TDashTab"    component={TeacherDashStack}                options={{ tabBarIcon: ({ color }) => <TabItem icon="home-outline"      label="Dashboard"  color={color} /> }} />
            <Tab.Screen name="TClassTab"   component={TeacherClassStack}               options={{ tabBarIcon: ({ color }) => <TabItem icon="book-outline"      label="Classes"    color={color} /> }} />
            <Tab.Screen name="TReqTab"     component={TeacherAttendanceRequestsScreen} options={{ tabBarIcon: ({ color }) => <TabItem icon="clipboard-outline" label="Requests"   color={color} /> }} />
            <Tab.Screen name="TSettingTab" component={TeacherSettingsScreen}           options={{ tabBarIcon: ({ color }) => <TabItem icon="settings-outline"  label="Settings"   color={color} /> }} />
        </Tab.Navigator>
    );
};

// ── Student Stack ─────────────────────────────────────────────────
const StudentDashStack = () => (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0277BD' }, headerTintColor: '#FFF', headerTitleStyle: { fontWeight: '800' } }}>
        <Stack.Screen name="StudentHome"    component={StudentDashboard}              options={{ headerShown: false }} />
        <Stack.Screen name="SAttReqTab"     component={StudentAttendanceRequestScreen} options={{ title: 'Attendance Requests' }} />
    </Stack.Navigator>
);

const StudentTabs = () => {
    const { theme: T } = useTheme();
    return (
        <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: T.tabBar, borderTopColor: T.tabBorder, height: 66, paddingBottom: 8 }, tabBarActiveTintColor: '#0277BD', tabBarInactiveTintColor: T.textMuted, tabBarShowLabel: false }}>
            <Tab.Screen name="SDashTab"    component={StudentDashStack}             options={{ tabBarIcon: ({ color }) => <TabItem icon="home-outline"     label="Dashboard"  color={color} /> }} />
            <Tab.Screen name="SCoursTab"   component={StudentCoursesScreen}         options={{ tabBarIcon: ({ color }) => <TabItem icon="book-outline"     label="Courses"    color={color} /> }} />
            <Tab.Screen name="SReqTab"     component={StudentAttendanceRequestScreen} options={{ tabBarIcon: ({ color }) => <TabItem icon="clipboard-outline" label="Requests" color={color} /> }} />
            <Tab.Screen name="SSettingTab" component={StudentSettingsScreen}        options={{ tabBarIcon: ({ color }) => <TabItem icon="settings-outline" label="Settings"   color={color} /> }} />
        </Tab.Navigator>
    );
};

// ── Tab Icon ──────────────────────────────────────────────────────
const TabItem = ({ icon, label, color }) => (
    <View style={{ alignItems: 'center', paddingTop: 4 }}>
        <Ionicons name={icon} size={22} color={color} />
        <Text style={{ fontSize: 9, fontWeight: '700', color, marginTop: 2 }}>{label}</Text>
    </View>
);

// ── Root Navigator ────────────────────────────────────────────────
const RootNavigator = () => {
    const { isLoading, userToken, userRole } = useContext(AuthContext);
    const { isDark } = useTheme();

    if (isLoading) return (
        <View style={[st.splash, { backgroundColor: isDark ? '#0F172A' : '#0A1628' }]}>
            <View style={st.logo}><Ionicons name="shield-checkmark" size={52} color="#FFF" /></View>
            <Text style={st.logoName}>Cryptus</Text>
            <ActivityIndicator color="#7C83FD" style={{ marginTop: 28 }} size="large" />
        </View>
    );

    const navKey = userToken ? `logged-in-${userRole}` : 'logged-out';

    return (
        <NavigationContainer key={navKey} theme={isDark ? DarkTheme : DefaultTheme}>
            {!userToken
                ? <AuthStack />
                : userRole === 'Admin'
                    ? <AdminTabs />
                    : userRole === 'Teacher'
                        ? <TeacherTabs />
                        : <StudentTabs />
            }
        </NavigationContainer>
    );
};

const st = StyleSheet.create({
    splash:   { flex: 1, justifyContent: 'center', alignItems: 'center' },
    logo:     { width: 100, height: 100, backgroundColor: '#7C83FD', borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 20, shadowColor: '#7C83FD', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 12 },
    logoName: { fontSize: 28, fontWeight: '900', color: '#FFF', letterSpacing: 3 },
});

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <ToastProvider>
                    <RootNavigator />
                </ToastProvider>
            </AuthProvider>
        </ThemeProvider>
    );
}
