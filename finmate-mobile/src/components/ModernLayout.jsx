import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    Platform,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import {
    Avatar,
    Divider,
    IconButton,
    Text,
    useTheme,
} from 'react-native-paper';
import Animated, {
    Easing,
    Extrapolate,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { useAuth } from '../contexts/AuthContext';
import { borderRadius, colors, shadows, spacing } from '../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.75;

const ModernLayout = ({ children, title, showBackButton = false, hideHeader = false }) => {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const navigation = useNavigation();
  const route = useRoute();
  const { user, logout } = useAuth();
  const theme = useTheme();
  
  // Animation values
  const drawerX = useSharedValue(-DRAWER_WIDTH);
  const overlayOpacity = useSharedValue(0);
  const headerHeight = useSharedValue(Platform.OS === 'ios' ? 110 : 80);
  const scrollY = useSharedValue(0);
  
  // Toggle drawer animation
  useEffect(() => {
    if (drawerVisible) {
      drawerX.value = withSpring(0, {
        damping: 30,
        stiffness: 300,
        mass: 0.8,
        overshootClamping: true,
        duration: 150
      });
      overlayOpacity.value = withTiming(0.5, {
        duration: 150,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      drawerX.value = withSpring(-DRAWER_WIDTH, {
        damping: 30,
        stiffness: 300,
        mass: 0.8,
        overshootClamping: true,
        duration: 150
      });
      overlayOpacity.value = withTiming(0, {
        duration: 150,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [drawerVisible]);
  
  // Animated styles
  const drawerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: drawerX.value }],
    };
  });
  
  const overlayAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: overlayOpacity.value,
      // When drawer is closed, make the overlay non-interactive
      pointerEvents: overlayOpacity.value > 0 ? 'auto' : 'none',
    };
  });
  
  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      height: headerHeight.value,
      opacity: interpolate(
        scrollY.value,
        [0, 50],
        [1, hideHeader ? 0 : 1],
        Extrapolate.CLAMP
      ),
      transform: [
        {
          translateY: interpolate(
            scrollY.value,
            [0, 50],
            [0, hideHeader ? -headerHeight.value : 0],
            Extrapolate.CLAMP
          ),
        },
      ],
    };
  });
  
  // Handle scroll for collapsible header
  const handleScroll = (event) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    scrollY.value = offsetY;
  };
  
  // Menu items for drawer
  const menuItems = [
    {
      title: 'Dashboard',
      icon: 'view-dashboard-outline',
      onPress: () => navigateTo('Dashboard'),
      active: route.name === 'Dashboard',
    },
    {
      title: 'Accounts',
      icon: 'bank-outline',
      onPress: () => navigateTo('Accounts'),
      active: route.name === 'Accounts',
    },
    {
      title: 'Transactions',
      icon: 'receipt',
      onPress: () => navigateTo('Transactions'),
      active: route.name === 'Transactions',
    },
  ];
  
  const toggleDrawer = () => setDrawerVisible(!drawerVisible);
  
  const navigateTo = (screenName) => {
    navigation.navigate(screenName);
    setDrawerVisible(false);
  };
  
  const handleLogout = () => {
    logout();
    navigation.navigate('Login');
    setDrawerVisible(false);
  };
  
  const handleBack = () => {
    navigation.goBack();
  };
  
  // Render drawer content
  const renderDrawerContent = () => (
    <View style={styles.drawerContent}>
      {/* Drawer Header with User Info */}
      <LinearGradient
        colors={[colors.primary.main, colors.primary.dark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.drawerHeader}
      >
        <View style={styles.userInfo}>
          <Avatar.Text
            size={60}
            label={user?.name?.substring(0, 2).toUpperCase() || 'U'}
            style={styles.avatar}
            color={colors.primary.contrastText}
            backgroundColor={colors.secondary.main}
          />
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>
          </View>
        </View>
      </LinearGradient>
      
      {/* Menu Items */}
      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.menuItem,
              item.active && styles.activeMenuItem,
            ]}
            onPress={item.onPress}
          >
            <MaterialCommunityIcons
              name={item.icon}
              size={24}
              color={item.active ? colors.primary.main : colors.neutral.text.primary}
            />
            <Text
              style={[
                styles.menuItemText,
                item.active && styles.activeMenuItemText,
              ]}
            >
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <Divider style={styles.divider} />
      
      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <MaterialCommunityIcons
          name="logout-variant"
          size={24}
          color={colors.neutral.text.primary}
        />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
      
      {/* App Version */}
      <Text style={styles.versionText}>FinMate v1.0.0</Text>
    </View>
  );
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.primary.dark}
        translucent={false}
      />
      
      {/* App Header */}
      {!hideHeader && (
        <Animated.View style={[styles.header, headerAnimatedStyle]}>
          <LinearGradient
            colors={[colors.primary.main, colors.primary.dark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                {showBackButton ? (
                  <IconButton
                    icon="arrow-left"
                    size={24}
                    iconColor={colors.primary.contrastText}
                    onPress={handleBack}
                  />
                ) : (
                  <IconButton
                    icon="menu"
                    size={24}
                    iconColor={colors.primary.contrastText}
                    onPress={toggleDrawer}
                  />
                )}
              </View>
              
              <Text style={styles.headerTitle}>{title || route.name}</Text>
              
              <View style={styles.headerRight}>
                <IconButton
                  icon="bell-outline"
                  size={24}
                  iconColor={colors.primary.contrastText}
                  onPress={() => {}}
                />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
      
      {/* Main Content */}
      <View style={styles.mainContainer}>
        <Animated.ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {children}
        </Animated.ScrollView>
      </View>
      
      {/* Drawer Overlay */}
      <Animated.View
        style={[styles.overlay, overlayAnimatedStyle]}
        onTouchStart={() => setDrawerVisible(false)}
      />
      
      {/* Drawer */}
      <Animated.View style={[styles.drawer, drawerAnimatedStyle]}>
        <BlurView intensity={20} tint="light" style={styles.blurView}>
          {renderDrawerContent()}
        </BlurView>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  header: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
    ...shadows.medium,
  },
  headerGradient: {
    width: '100%',
    height: '100%',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    height: '100%',
    paddingTop: Platform.OS === 'ios' ? 0 : StatusBar.currentHeight,
  },
  headerLeft: {
    width: 40,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.primary.contrastText,
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
    marginTop: Platform.OS === 'ios' ? 110 : 80,
  },
  contentContainer: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 998,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: DRAWER_WIDTH,
    height: SCREEN_HEIGHT,
    zIndex: 999,
    backgroundColor: 'transparent',
  },
  blurView: {
    flex: 1,
  },
  drawerContent: {
    flex: 1,
    backgroundColor: colors.neutral.white,
  },
  drawerHeader: {
    padding: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.lg : spacing.lg + StatusBar.currentHeight,
    paddingBottom: spacing.xl,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    marginRight: spacing.md,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary.contrastText,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: spacing.xs,
  },
  menuContainer: {
    padding: spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  activeMenuItem: {
    backgroundColor: `${colors.primary.main}15`,
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: spacing.md,
    color: colors.neutral.text.primary,
  },
  activeMenuItemText: {
    color: colors.primary.main,
    fontWeight: '600',
  },
  divider: {
    marginVertical: spacing.md,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: 'auto',
  },
  logoutText: {
    fontSize: 16,
    marginLeft: spacing.md,
    color: colors.neutral.text.primary,
  },
  versionText: {
    fontSize: 12,
    color: colors.neutral.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.md,
  },
  mainContainer: {
    flex: 1,
  },
});

export default ModernLayout; 