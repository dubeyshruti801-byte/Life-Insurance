enum MobileRole { customer, agent, staffUnsupported }

class AuthUser {
  final int id;
  final String fullName;
  final String email;
  final String? mobile;
  final String roleRaw;
  final bool isActive;

  const AuthUser({
    required this.id,
    required this.fullName,
    required this.email,
    this.mobile,
    required this.roleRaw,
    this.isActive = true,
  });

  MobileRole get mobileRole {
    final normalized = roleRaw.trim().toUpperCase();
    if (normalized == 'CUSTOMER' || normalized == 'CU') {
      return MobileRole.customer;
    }
    if (normalized == 'AGENT' || normalized == 'AG') {
      return MobileRole.agent;
    }
    return MobileRole.staffUnsupported;
  }

  bool get isCustomer => mobileRole == MobileRole.customer;
  bool get isAgent => mobileRole == MobileRole.agent;
  bool get isAllowedOnMobile => mobileRole != MobileRole.staffUnsupported;

  String get displayRole {
    switch (mobileRole) {
      case MobileRole.customer:
        return 'Customer';
      case MobileRole.agent:
        return 'Agent';
      case MobileRole.staffUnsupported:
        return roleRaw;
    }
  }

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: int.tryParse(json['id']?.toString() ?? '') ?? 0,
      fullName: json['fullName']?.toString() ??
          json['name']?.toString() ??
          'User',
      email: json['email']?.toString() ?? '',
      mobile: json['mobile']?.toString(),
      roleRaw: json['role']?.toString() ?? '',
      isActive: json['isActive'] == null ? true : json['isActive'] == true || json['isActive'] == 1,
    );
  }
}

class LoginResult {
  final String token;
  final AuthUser user;

  const LoginResult({required this.token, required this.user});
}
